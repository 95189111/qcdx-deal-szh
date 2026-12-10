import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import { defineStore } from 'pinia'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from './user'

const prefix = 'qcdx:collection:'
const guest = prefix + 'guest:'

function collectionScope(info) {
  if (!info) return guest
  const account = info.username ? 'user:' + info.username : 'id:' + info.id
  return prefix + encodeURIComponent(account) + ':'
}

// 早期的购物车只记录商品 ID，每条旧记录对应一件商品。
function quantityOf(row) {
  return Number.isSafeInteger(row.quantity) && row.quantity > 0 ? row.quantity : 1
}

// 每件商品独立存储，其他标签页增删不同商品时不会相互覆盖。
function readEntries(scope) {
  const entries = new Map()
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(scope)) continue
    try {
      const entry = JSON.parse(localStorage.getItem(key))
      if (entry?.id && ['cart', 'favorite'].includes(entry.kind)) {
        if (entry.kind === 'cart') entry.quantity = quantityOf(entry)
        entries.set(key.slice(scope.length), entry)
      }
    } catch {
      // 忽略单个无效记录，其他记录仍然可用。
    }
  }
  return entries
}

export const useCollectionStore = defineStore('collection', () => {
  const user = useUserStore()
  const router = useRouter()
  const scope = computed(() => collectionScope(user.userInfo))
  const entries = shallowRef(new Map())

  function reload() {
    entries.value = readEntries(scope.value)
  }
  watch(scope, () => {
    entries.value = new Map()
    try {
      if (scope.value !== guest) {
        for (const [key, entry] of readEntries(guest)) {
          const accountKey = scope.value + key
          if (localStorage.getItem(accountKey) === null) {
            localStorage.setItem(accountKey, JSON.stringify(entry))
          }
          localStorage.removeItem(guest + key)
        }
      }
      reload()
    } catch {
      ElMessage.warning('无法读取或合并本地商品清单，请检查浏览器存储设置')
    }
  }, { immediate: true, flush: 'sync' })

  function sync(event) {
    if (event.storageArea === localStorage && (event.key === null || event.key.startsWith(scope.value))) reload()
  }
  window.addEventListener('storage', sync)
  onScopeDispose(() => window.removeEventListener('storage', sync))

  const sorted = computed(() => [...entries.value.values()].sort((a, b) => b.addedAt - a.addedAt))
  const cart = computed(() => sorted.value.filter(entry => entry.kind === 'cart'))
  const cartCount = computed(() => cart.value.reduce((sum, row) => sum + row.quantity, 0))
  const favorites = computed(() => sorted.value.filter(entry => entry.kind === 'favorite'))
  const isFavorite = id => entries.value.has('favorite:' + id)
  const inCart = id => entries.value.has('cart:' + id)

  function save(kind, id, entry) {
    const key = kind + ':' + id
    try {
      if (entry) localStorage.setItem(scope.value + key, JSON.stringify(entry))
      else localStorage.removeItem(scope.value + key)
      const updated = new Map(entries.value)
      if (entry) updated.set(key, entry)
      else updated.delete(key)
      entries.value = updated
      return true
    } catch {
      ElMessage.error('保存失败，请检查浏览器存储空间和设置')
      return false
    }
  }
  function toggleFavorite(product) {
    const id = String(product.id)
    const entry = isFavorite(id) ? null : { kind: 'favorite', id, addedAt: Date.now() }
    if (save('favorite', id, entry)) ElMessage.success(entry ? '已添加到收藏' : '已取消收藏')
  }
  function addToCart(product) {
    const id = String(product.id)
    if (product.status === '已售出' || inCart(id)) return
    if (!user.userInfo) {
      router.push({ name: 'login', query: { redirect: '/product/' + id } })
      return
    }
    if (save('cart', id, { kind: 'cart', id, addedAt: Date.now(), selected: true, quantity: 1 })) {
      ElMessage.success('已添加到购物车')
    }
  }
  function removeFromCart(id) {
    if (save('cart', id, null)) ElMessage.success('已从购物车移除')
  }
  function matchesReceiptRow(entry, row) {
    return entry?.kind === 'cart' && entry.selected &&
      entry.addedAt === row.cartToken && quantityOf(entry) === row.quantity
  }
  function checkoutStillValid(buyer, rows) {
    const owner = collectionScope(buyer)
    if (!buyer || owner !== collectionScope(JSON.parse(localStorage.getItem('userInfo')))) return false
    return rows.every(row => {
      const entry = JSON.parse(localStorage.getItem(owner + 'cart:' + row.product.id))
      return matchesReceiptRow(entry, row)
    })
  }
  // 成交期间切换账号或重新加入了商品，只清理原账号中此次确认的记录。
  function removePurchased(buyer, rows) {
    const owner = collectionScope(buyer)
    try {
      for (const row of rows) {
        const key = owner + 'cart:' + row.product.id
        if (matchesReceiptRow(JSON.parse(localStorage.getItem(key)), row)) localStorage.removeItem(key)
      }
      if (owner === scope.value) reload()
    } catch {
      ElMessage.warning('购买已记录，购物车清理失败，请刷新后检查')
    }
  }
  function updateCartRow(id, update) {
    try {
      const row = JSON.parse(localStorage.getItem(scope.value + 'cart:' + id))
      if (row?.kind !== 'cart') {
        reload()
        return
      }
      row.quantity = quantityOf(row)
      update(row)
      save('cart', id, row)
    } catch {
      ElMessage.error('无法读取购物车，请刷新后重试')
    }
  }
  function setSelected(id, selected) {
    updateCartRow(id, row => { row.selected = selected })
  }
  function changeQuantity(id, delta) {
    if (delta !== 1 && delta !== -1) return
    updateCartRow(id, row => {
      const next = row.quantity + delta
      if (next > 0 && Number.isSafeInteger(next)) row.quantity = next
    })
  }

  return { cart, cartCount, favorites, isFavorite, inCart, toggleFavorite, addToCart, removeFromCart,
    setSelected, changeQuantity, checkoutStillValid, removePurchased }
})
