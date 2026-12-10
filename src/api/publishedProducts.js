// 发布的数据和图片保存在当前站点的 IndexedDB 中，刷新后可再次读取。
const localPrefix = 'local-'
const imageUrls = new Map()

const changeEvent = 'qcdx:market-change'

if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === changeEvent) window.dispatchEvent(new Event(changeEvent))
  })
}

function notifyChange() {
  window.dispatchEvent(new Event(changeEvent))
  try {
    localStorage.setItem(changeEvent, Date.now() + ':' + Math.random())
  } catch {
    // 当前页面已经收到通知；部分浏览器可能单独禁用 localStorage。
  }
}

function openMarket() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('qcdx-deal-szh-published', 3)
    open.onupgradeneeded = ({ oldVersion }) => {
      if (oldVersion < 1) {
        open.result.createObjectStore('products', { keyPath: 'key', autoIncrement: true })
      }
      if (oldVersion < 2) {
        const purchases = open.result.createObjectStore('purchases', { keyPath: 'productId' })
        purchases.createIndex('buyer', 'buyerKey')
      }
      if (oldVersion < 3) {
        const returned = open.result.createObjectStore('returnedPurchases', { keyPath: ['orderId', 'productId'] })
        returned.createIndex('buyer', 'buyerKey')
      }
    }
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}

function readRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function transact(stores, mode, operation) {
  const db = await openMarket()
  try {
    const tx = db.transaction(stores, mode)
    const done = new Promise((resolve, reject) => {
      tx.oncomplete = resolve
      tx.onabort = () => reject(tx.error || new Error('本地交易未完成，请重试'))
    })
    const work = Promise.resolve().then(() => operation(tx)).catch(error => {
      try { tx.abort() } catch { /* 失败的请求可能已中止事务。 */ }
      throw error
    })
    const [result] = await Promise.all([work, done])
    return result
  } finally {
    db.close()
  }
}

async function withStore(mode, operation) {
  const request = await transact(['products'], mode, tx => operation(tx.objectStore('products')))
  return request.result
}

export function isPublishedId(id) {
  return /^local-[1-9]\d*$/.test(String(id))
}

// 同一商品的图片不可变。每次打开页面重新从本地文件创建预览地址。
function imageUrl(key, index, blob) {
  const cacheKey = key + '/' + index
  if (!imageUrls.has(cacheKey)) imageUrls.set(cacheKey, URL.createObjectURL(blob))
  return imageUrls.get(cacheKey)
}

function asProduct(record, detail = false) {
  const { key, photos, ...product } = record
  const image = imageUrl(key, 0, photos[0])
  return {
    ...product,
    id: localPrefix + key,
    image,
    ...(detail && { images: photos.map((photo, index) => imageUrl(key, index, photo)) }),
  }
}

function collectPublished(store, limit, include = () => true) {
  const result = []
  const request = store.openCursor(null, 'prev')
  request.onsuccess = () => {
    const cursor = request.result
    if (!cursor) return
    if (include(cursor.value)) result.push(asProduct(cursor.value))
    if (limit == null || result.length < limit) cursor.continue()
  }
  return { result }
}

export async function readPublishedProducts(limit) {
  try {
    if (!globalThis.indexedDB) return []
    // 自增主键按发布顺序递增，首页读满四件后就停止打开游标。
    return await withStore('readonly', store => collectPublished(store, limit))
  } catch {
    // 浏览器禁止站点存储时，首页和分类列表仍可展示内置商品。
    return []
  }
}

export async function readPublishedProduct(id) {
  const key = Number(String(id).slice(localPrefix.length))
  const record = await withStore('readonly', store => store.get(key))
  return record ? asProduct(record, true) : null
}

export async function savePublishedProduct(fields, images, seller) {
  requireMarketAccount(seller, '发布商品')
  const photos = await Promise.all(images.map(async image => {
    if (image instanceof Blob) return image
    const response = await fetch(image)
    if (!response.ok) throw new Error('无法读取商品图片')
    return response.blob()
  }))
  const time = new Date()
  const publishTime = time.toLocaleDateString('sv-SE') + ' ' +
    time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
  const key = await transact(['products'], 'readwrite', async tx => {
    const account = requireMarketAccount(seller, '发布商品')
    const id = await readRequest(tx.objectStore('products').add({
      ...fields,
      seller: {
        id: account.id ?? null,
        username: account.username || '',
        nickname: account.nickname || account.username,
        avatar: account.avatar || '/images/avatar.png',
        school: account.school || '',
      },
      photos,
      publishTime,
      viewCount: 0,
      status: '在售',
    }))
    requireMarketAccount(seller, '发布商品')
    return id
  })
  notifyChange()
  return localPrefix + key
}

const hasId = user => user?.id != null && String(user.id).trim() !== ''

function accountKey(user) {
  if (hasId(user)) return 'id:' + user.id
  return user?.username?.trim() ? 'username:' + user.username.trim() : null
}

export function requireMarketAccount(user, action) {
  let current
  try { current = JSON.parse(localStorage.getItem('userInfo')) } catch { /* 无法读取登录信息。 */ }
  if (!accountKey(user) || !accountKey(current)) throw new Error('请先登录后再' + action)
  if (accountKey(current) !== accountKey(user)) throw new Error('登录账号已变化，请重新' + action)
  return current
}

export function isMyListing(user, product) {
  const seller = product?.seller
  if (!user || !seller) return false
  if (hasId(seller)) return hasId(user) && String(seller.id) === String(user.id)
  // 仅使用明确记录的账号名。匿名发布时显示的昵称不能用于判断归属。
  return !!seller.username && seller.username === user.username
}

export async function readMyListings(user) {
  if (!accountKey(user)) return []
  const products = await withStore('readonly', store =>
    collectPublished(store, undefined, product => isMyListing(user, product))
  )
  return withSaleStatus(products)
}

export async function deletePublishedProduct(user, id) {
  requireMarketAccount(user, '删除商品')
  if (!isPublishedId(id)) throw new Error('只能删除自己发布的在售商品')
  const key = Number(id.slice(localPrefix.length))
  await transact(['products', 'purchases'], 'readwrite', async tx => {
    const account = requireMarketAccount(user, '删除商品')
    const products = tx.objectStore('products')
    const record = await readRequest(products.get(key))
    if (!record) throw new Error('商品已删除')
    if (!isMyListing(account, record)) throw new Error('只能删除自己发布的商品')
    const receipt = await readRequest(tx.objectStore('purchases').getKey(id))
    if (record.status !== '在售' || receipt !== undefined) throw new Error('已售出的商品需要保留成交记录，无法删除')
    await readRequest(products.delete(key))
    requireMarketAccount(user, '删除商品')
  })
  notifyChange()
}

export async function withSaleStatus(products) {
  if (!products.length) return products
  let sold
  try {
    const keys = await transact(['purchases'], 'readonly', tx =>
      readRequest(tx.objectStore('purchases').getAllKeys())
    )
    sold = new Set(keys)
  } catch {
    // 浏览器禁用本地存储时，内置商品仍可浏览，购买无法提交。
    return products
  }
  return products.map(product => sold.has(String(product.id)) ? { ...product, status: '已售出' } : product)
}

export async function readMyPurchases(user) {
  const owner = accountKey(user)
  if (!owner) return []
  const [active, returned] = await transact(['purchases', 'returnedPurchases'], 'readonly', tx =>
    Promise.all(['purchases', 'returnedPurchases'].map(store =>
      readRequest(tx.objectStore(store).index('buyer').getAll(owner))
    ))
  )
  return [...active, ...returned].sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt)).map(receipt => {
    const { buyerKey: account, cover, ...row } = receipt
    if (cover) row.product.image = imageUrl('purchase-' + row.productId, 0, cover)
    return row
  })
}

export async function deleteMyPurchase(user, productId, orderId) {
  const owner = accountKey(requireMarketAccount(user, '删除购买记录'))
  const id = String(productId)
  const changed = await transact(['purchases', 'returnedPurchases'], 'readwrite', async tx => {
    const archive = tx.objectStore('returnedPurchases')
    const returned = await readRequest(archive.get([orderId, id]))
    if (returned) {
      if (returned.buyerKey !== owner) throw new Error('只能删除自己的购买记录')
      await readRequest(archive.delete([orderId, id]))
      requireMarketAccount(user, '删除购买记录')
      return true
    }
    const sales = tx.objectStore('purchases')
    const receipt = await readRequest(sales.get(id))
    requireMarketAccount(user, '删除购买记录')
    if (!receipt?.buyerKey || receipt.orderId !== orderId) return false
    if (receipt.buyerKey !== owner) throw new Error('只能删除自己的购买记录')
    // 从买家索引移除这条记录。商品主键和成交快照继续用于标记已售。
    delete receipt.buyerKey
    await readRequest(sales.put(receipt))
    requireMarketAccount(user, '删除购买记录')
    return true
  })
  if (changed) notifyChange()
}

export const returnReasons = [
  '实物与描述不符', '商品有质量或功能问题', '收到时有破损', '缺少配件或物品',
  '型号、尺寸或版本不合适', '买错了或不再需要', '其他原因',
]

export async function returnPurchase(user, orderId, productId, reason, note = '') {
  const owner = accountKey(requireMarketAccount(user, '申请退货'))
  const id = String(productId)
  if (!returnReasons.includes(reason)) throw new Error('请选择退货原因')
  if (typeof note !== 'string' || note.length > 300) throw new Error('退货说明限 300 字以内')
  if (reason === '其他原因' && !note.trim()) throw new Error('请填写具体退货原因')
  // 商品编号锁住当前成交记录；订单号和商品编号一起定位历史记录。
  // 归档和释放商品在一个事务中完成，重复申请不会改动后来买家的订单。
  const changed = await transact(['purchases', 'returnedPurchases'], 'readwrite', async tx => {
    const archive = tx.objectStore('returnedPurchases')
    const returned = await readRequest(archive.get([orderId, id]))
    requireMarketAccount(user, '申请退货')
    if (returned?.buyerKey === owner) return false
    const sales = tx.objectStore('purchases')
    const receipt = await readRequest(sales.get(id))
    if (!receipt || receipt.orderId !== orderId || receipt.buyerKey !== owner) {
      throw new Error('这条购买记录已变化，请刷新后重试')
    }
    const returnInfo = { status: '已退货', approvedAt: new Date().toISOString(), reason, note: note.trim() }
    await readRequest(archive.add({ ...receipt, returnInfo }))
    await readRequest(sales.delete(id))
    requireMarketAccount(user, '申请退货')
    return true
  })
  if (changed) notifyChange()
  return changed
}

export async function savePurchases(user, rows, builtInProducts) {
  const owner = accountKey(requireMarketAccount(user, '购买'))
  if (!rows.length) throw new Error('请选择要购买的商品')
  const purchasedAt = new Date().toISOString()
  const orderId = 'order-' + Date.now() + '-' + crypto.getRandomValues(new Uint32Array(1))[0]
  const catalog = new Map(builtInProducts.map(product => [String(product.id), product]))
  // 每件二手商品只能成交一次。唯一主键和同一个事务保证整单同时成交或回滚。
  await transact(['products', 'purchases'], 'readwrite', async tx => {
    requireMarketAccount(user, '购买')
    const sales = tx.objectStore('purchases')
    let orderCents = 0
    for (const { product: shown, quantity, cartToken } of rows) {
      const id = String(shown?.id)
      let product = catalog.get(id)
      let cover = null
      if (isPublishedId(id)) {
        const key = Number(id.slice(localPrefix.length))
        const local = await readRequest(tx.objectStore('products').get(key))
        if (local) {
          const { key: recordKey, photos, ...fields } = local
          product = { ...fields, id, image: '' }
          cover = photos[0]
        }
      }
      if (!product) throw new Error('商品已失效，请刷新后重试')
      if (isMyListing(user, product)) throw new Error('无法购买自己发布的商品')
      if (product.status !== '在售' || await readRequest(sales.getKey(id)) !== undefined) {
        throw new Error('「' + product.title + '」已售出')
      }
      if (!Number.isSafeInteger(quantity) || quantity < 1) throw new Error('商品数量无效')
      if (!Number.isFinite(product.price) || product.price < 0 || shown.price !== product.price) {
        throw new Error('商品价格已变化，请刷新后重试')
      }
      const cents = Math.round(product.price * 100) * quantity
      orderCents += cents
      if (!Number.isSafeInteger(orderCents)) throw new Error('购买数量过大')
      await readRequest(sales.add({
        productId: id,
        product: { ...product, status: '已售出' },
        cover,
        buyerKey: owner,
        orderId,
        purchasedAt,
        quantity,
        unitPrice: product.price,
        total: cents / 100,
        cartToken,
      }))
    }
    requireMarketAccount(user, '购买')
  })
  notifyChange()
  return { orderId, purchasedAt }
}
