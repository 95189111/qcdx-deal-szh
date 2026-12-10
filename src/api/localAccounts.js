import { scryptAsync } from '@noble/hashes/scrypt.js'
import { bytesToHex, randomBytes } from '@noble/hashes/utils.js'
import { demoAccount } from './demoAccount.js'

// 账号资料和密码校验值保存在浏览器中，登录会话仍由 user store 管理。
async function withAccounts(mode, operation) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('qcdx-deal-accounts', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('accounts', { keyPath: 'userInfo.username' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('accounts', mode)
      const request = operation(tx.objectStore('accounts'))
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error || request.error)
    })
  } finally {
    db.close()
  }
}

const passwordDigest = async (password, salt) =>
  bytesToHex(await scryptAsync(password, salt, { N: 16384, r: 8, p: 1, dkLen: 64 }))

export async function registerLocalAccount(data) {
  const username = data.username?.trim()
  if (!username || typeof data.password !== 'string' || data.password.length < 6 || !data.password.trim()) {
    throw new Error('请输入用户名和至少 6 位的密码')
  }
  if (username === 'admin' || username === demoAccount.userInfo.username) throw new Error('用户名已存在')
  const userInfo = {
    id: 'local-' + bytesToHex(randomBytes(16)),
    username,
    nickname: username,
    avatar: '/images/avatar.png',
    school: data.school,
    studentId: data.studentId,
    email: data.email,
  }
  const salt = bytesToHex(randomBytes(16))
  const hash = await passwordDigest(data.password, salt)
  try {
    // add 在同一事务中检查用户名唯一性，也能处理两个标签页同时注册。
    await withAccounts('readwrite', store => store.add({ userInfo, salt, hash }))
  } catch (error) {
    if (error?.name === 'ConstraintError') throw new Error('用户名已存在')
    throw new Error('账号未保存，请检查浏览器存储空间和权限后重试')
  }
  return { code: 200, message: '注册成功', data: null }
}

export async function findLocalLogin(data) {
  const username = data.username?.trim()
  let account
  try {
    account = await withAccounts('readonly', store => store.get(username))
  } catch {
    throw new Error('无法读取账号，请检查浏览器存储权限后重试')
  }
  if (!account) return null
  if (typeof data.password !== 'string' || await passwordDigest(data.password, account.salt) !== account.hash) {
    throw new Error('用户名或密码错误')
  }
  return { code: 200, message: '登录成功', data: { userInfo: account.userInfo } }
}
