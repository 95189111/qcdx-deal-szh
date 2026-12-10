// 发布的数据和图片保存在当前站点的 IndexedDB 中，刷新后可再次读取。
const localPrefix = 'local-'
const imageUrls = new Map()

function withStore(mode, operation) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('qcdx-deal-szh-published', 1)
    open.onupgradeneeded = () => {
      open.result.createObjectStore('products', { keyPath: 'key', autoIncrement: true })
    }
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      try {
        const transaction = db.transaction('products', mode)
        const request = operation(transaction.objectStore('products'))
        transaction.oncomplete = () => {
          db.close()
          resolve(request.result)
        }
        transaction.onabort = () => {
          db.close()
          reject(transaction.error || new Error('商品数据读写失败'))
        }
      } catch (error) {
        db.close()
        reject(error)
      }
    }
  })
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

export async function readPublishedProducts(limit) {
  try {
    if (!globalThis.indexedDB) return []
    // 自增主键按发布顺序递增，首页读满四件后就停止打开游标。
    return await withStore('readonly', store => {
      const result = []
      const request = store.openCursor(null, 'prev')
      request.onsuccess = () => {
        const cursor = request.result
        if (!cursor) return
        result.push(asProduct(cursor.value))
        if (limit == null || result.length < limit) cursor.continue()
      }
      return { result }
    })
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
  const photos = await Promise.all(images.map(async image => {
    if (image instanceof Blob) return image
    const response = await fetch(image)
    if (!response.ok) throw new Error('无法读取商品图片')
    return response.blob()
  }))
  const time = new Date()
  const publishTime = time.toLocaleDateString('sv-SE') + ' ' +
    time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
  const key = await withStore('readwrite', store => store.add({
    ...fields,
    seller: {
      id: seller?.id ?? null,
      nickname: seller?.nickname || seller?.username || '校园用户',
      avatar: seller?.avatar || '/images/avatar.png',
      school: seller?.school || '',
    },
    photos,
    publishTime,
    viewCount: 0,
    status: '在售',
  }))
  return localPrefix + key
}
