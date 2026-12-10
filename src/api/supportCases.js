import { requireMarketAccount } from './publishedProducts'

export const evidenceLimit = 4
export const evidenceBytes = 5 * 1024 * 1024
export const evidenceTypes = ['image/jpeg', 'image/png', 'image/webp']
export const supportChangedKey = 'qcdx:support-change'

function openSupportDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('qcdx-platform-support', 1)
    req.onupgradeneeded = () => {
      const db = req.result
      const turns = db.createObjectStore('turns', { keyPath: 'id' })
      turns.createIndex('conversation', ['owner', 'scope'])
      const cases = db.createObjectStore('cases', { keyPath: 'id' })
      cases.createIndex('owner', 'owner')
      const photos = db.createObjectStore('photos', { keyPath: 'id' })
      photos.createIndex('case', ['owner', 'caseId'])
    }
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
  })
}

function read(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export function supportOwner(account) {
  if (!account) return ''
  return account.id != null ? 'id:' + account.id : 'username:' + account.username
}

async function transaction(account, stores, mode, work) {
  const db = await openSupportDb()
  try {
    const owner = supportOwner(requireMarketAccount(account, '访问客服记录'))
    const tx = db.transaction(stores, mode)
    const finished = new Promise((resolve, reject) => {
      tx.oncomplete = resolve
      tx.onabort = () => reject(tx.error || new Error('客服记录操作已中止'))
    })
    const result = Promise.resolve().then(() => work(tx, owner)).then(value => {
      requireMarketAccount(account, '访问客服记录')
      return value
    }).catch(error => {
      try { tx.abort() } catch { /* 事务可能已中止。 */ }
      throw error
    })
    const [value] = await Promise.all([result, finished])
    if (mode === 'readwrite') {
      try { localStorage.setItem(supportChangedKey, crypto.randomUUID()) } catch { /* 本页会自行刷新。 */ }
    }
    return value
  } finally {
    db.close()
  }
}

export function readSupportHistory(account, scope) {
  return transaction(account, ['turns', 'cases'], 'readonly', async (tx, owner) => {
    const [turns, cases] = await Promise.all([
      read(tx.objectStore('turns').index('conversation').getAll([owner, scope])),
      read(tx.objectStore('cases').index('owner').getAll(owner)),
    ])
    return {
      turns: turns.sort((a, b) => a.time - b.time),
      cases: cases.sort((a, b) => b.time - a.time),
    }
  })
}

export function addSupportTurn(account, scope, turn) {
  return transaction(account, ['turns'], 'readwrite', (tx, owner) =>
    read(tx.objectStore('turns').add({ ...turn, owner, scope })))
}

function addPhotos(tx, owner, caseId, files) {
  return Promise.all(files.map(file => read(tx.objectStore('photos').add({
    id: crypto.randomUUID(), owner, caseId, blob: file, name: file.name,
  }))))
}

function validatePhotos(files, existingCount) {
  if (files.length + existingCount > evidenceLimit) throw new Error('每个工单最多保存 4 张图片')
  if (files.some(file => !evidenceTypes.includes(file.type) || file.size > evidenceBytes || !file.size)) {
    throw new Error('请使用 5 MB 以内的 JPG、PNG 或 WebP 图片')
  }
}

export function createSupportCase(account, scope, details, files) {
  validatePhotos(files, 0)
  return transaction(account, ['cases', 'photos'], 'readwrite', async (tx, owner) => {
    const id = 'KF-' + crypto.randomUUID()
    const ticket = { ...details, id, owner, scope, time: Date.now(), status: '已登记', evidenceCount: files.length }
    await Promise.all([read(tx.objectStore('cases').add(ticket)), addPhotos(tx, owner, id, files)])
    return ticket
  })
}

export function readCasePhotos(account, caseId) {
  return transaction(account, ['photos'], 'readonly', (tx, owner) =>
    read(tx.objectStore('photos').index('case').getAll([owner, caseId])))
}

export function appendCasePhotos(account, caseId, files) {
  return transaction(account, ['cases', 'photos'], 'readwrite', async (tx, owner) => {
    const store = tx.objectStore('cases')
    const ticket = await read(store.get(caseId))
    if (!ticket || ticket.owner !== owner) throw new Error('当前账号没有这条工单')
    validatePhotos(files, ticket.evidenceCount)
    ticket.evidenceCount += files.length
    await Promise.all([read(store.put(ticket)), addPhotos(tx, owner, caseId, files)])
    return ticket
  })
}
