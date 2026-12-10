import { scrypt } from '@noble/hashes/scrypt.js'
import { bytesToHex, randomBytes } from '@noble/hashes/utils.js'
import { demoAccount } from '../api/demoAccount.js'

const accounts = new Map([[demoAccount.userInfo.username, demoAccount]])

const hashPassword = (password, salt) =>
  bytesToHex(scrypt(password, salt, { N: 16384, r: 8, p: 1, dkLen: 64 }))

export default [
  {
    url: '/api/user/register',
    method: 'post',
    response: ({ body }) => {
      const username = typeof body?.username === 'string' ? body.username.trim() : ''
      const password = body?.password
      if (!username || typeof password !== 'string' || !password.trim()) {
        return { code: 400, message: '请输入用户名和密码', data: null }
      }
      if (username === 'admin' || accounts.has(username)) {
        return { code: 409, message: '用户名已存在', data: null }
      }
      const salt = bytesToHex(randomBytes(16))
      const userInfo = { id: accounts.size + 2, username, nickname: username, avatar: '/images/avatar.png',
        email: body.email, school: body.school, studentId: body.studentId }
      accounts.set(username, { userInfo, salt, hash: hashPassword(password, salt) })
      return { code: 200, message: '注册成功', data: null }
    }
  },
  {
    url: '/api/user/login',
    method: 'post',
    response: ({ body }) => {
      const username = body?.username || ''
      const password = body?.password || ''

      const account = accounts.get(username)
      if (account && typeof password === 'string' && hashPassword(password, account.salt) === account.hash) {
        return { code: 200, message: '登录成功', data: { userInfo: account.userInfo } }
      }

      if (username === 'admin' && password === '123456') {
        return {
          code: 200,
          message: '登录成功',
          data: {
            userInfo: {
              id: 1,
              username: 'admin',
              nickname: '管理员',
              avatar: '/images/avatar5.webp',
              phone: '13800138000',
              email: 'admin@campus.com',
              school: '汽车大学',
              studentId: '2021001001'
            }
          }
        }
      }
      return {
        code: 401,
        message: '用户名或密码错误',
        data: null
      }
    }
  }
]
