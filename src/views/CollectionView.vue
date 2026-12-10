<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowRight, CircleCheckFilled, Delete, Minus, Plus, ShoppingCart, Star } from '@element-plus/icons-vue'
import qrcode from 'qrcode-generator'
import { publicImage } from '../assets/publicImage'
import { useCollectionStore } from '../stores/collection'
import { useUserStore } from '../stores/user'
import { buyProducts, getList, isMyListing } from '../api/index'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const collection = useCollectionStore()
const isCart = computed(() => route.name === 'cart')
const records = computed(() => isCart.value ? collection.cart : collection.favorites)
const catalog = ref(new Map())
const loading = ref(false)
const failed = ref(false)
const retry = ref(0)
watch([() => JSON.stringify(records.value.map(row => row.id)), retry], async ([, attempt], [, previousAttempt], onCleanup) => {
  loading.value = false
  failed.value = false
  if (!records.value.length || (attempt === previousAttempt && records.value.every(row => catalog.value.has(row.id)))) return
  let current = true
  onCleanup(() => { current = false })
  loading.value = true
  try {
    const result = await getList({})
    if (current) catalog.value = new Map(result.data.map(item => [String(item.id), item]))
  } catch {
    if (current) failed.value = true
  } finally {
    if (current) loading.value = false
  }
}, { immediate: true })

const refreshCatalog = () => { retry.value++ }
onMounted(() => window.addEventListener('qcdx:market-change', refreshCatalog))
onUnmounted(() => window.removeEventListener('qcdx:market-change', refreshCatalog))
const items = computed(() => records.value.map(row => ({ ...row, product: catalog.value.get(row.id) })))
function purchasable(row) {
  return !!row.product && row.product.status !== '已售出' && !isMyListing(user.userInfo, row.product)
}
const available = computed(() => items.value.filter(purchasable))
const selected = computed(() => available.value.filter(row => row.selected))
const selectedCount = computed(() => selected.value.reduce((sum, row) => sum + row.quantity, 0))
const total = computed(() => selected.value.reduce((cents, row) => cents + Math.round(row.product.price * 100) * row.quantity, 0) / 100)
function selectAll(checked) {
  available.value.forEach(row => collection.setSelected(row.id, checked))
}
const money = value => Number(value).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
const page = ref(null)
const announcement = ref('')
const confirmation = shallowRef(null)
const showConfirmation = ref(false)
const buying = ref(false)
const purchased = ref(false)
const secondsLeft = ref(5)
let paymentTimer

function closeCheckout() {
  window.clearTimeout(paymentTimer)
  confirmation.value = null
  showConfirmation.value = false
}
onUnmounted(closeCheckout)

watch([() => user.userInfo?.username, () => user.userInfo?.id, isCart], () => {
  if (!user.userInfo && showConfirmation.value && isCart.value) {
    router.replace({ name: 'login', query: { redirect: '/cart' } })
  }
  closeCheckout()
  purchased.value = false
}, { flush: 'sync' })
watch(catalog, current => {
  if (!showConfirmation.value || buying.value || purchased.value) return
  const unavailable = confirmation.value?.rows.some(row =>
    !purchasable({ product: current.get(String(row.product.id)) }))
  if (unavailable) {
    closeCheckout()
    ElMessage.warning('所选商品已下架或售出，请重新选择')
  }
})

function openCheckout() {
  if (!selected.value.length || buying.value || showConfirmation.value) return
  if (!user.userInfo) {
    router.push({ path: '/login', query: { redirect: '/cart' } })
    return
  }
  purchased.value = false
  secondsLeft.value = 5
  const code = qrcode(0, 'M')
  const reference = crypto.getRandomValues(new Uint32Array(1))[0].toString(16)
  code.addData('QCDX DEMO PAYMENT | CNY ' + total.value.toFixed(2) + ' | ' + reference + ' | NO REAL CHARGE')
  code.make()
  confirmation.value = {
    buyer: { ...user.userInfo },
    rows: selected.value.map(row => ({ product: row.product, quantity: row.quantity, cartToken: row.addedAt })),
    count: selectedCount.value,
    total: total.value,
    qr: code.createDataURL(6, 24),
  }
  showConfirmation.value = true
}

// 从二维码可见时开始计时，取消或离开购物车会清除定时器。
function startPaymentTimer() {
  const order = confirmation.value
  if (!order || buying.value || purchased.value) return
  window.clearTimeout(paymentTimer)
  const deadline = Date.now() + 5000
  function tick() {
    if (confirmation.value !== order) return
    const remaining = Math.max(0, deadline - Date.now())
    secondsLeft.value = Math.ceil(remaining / 1000)
    if (remaining > 0) paymentTimer = window.setTimeout(tick, Math.min(remaining, 1000))
    else confirmPurchase(order)
  }
  tick()
}

async function confirmPurchase(order) {
  if (confirmation.value !== order || buying.value || purchased.value) return
  buying.value = true
  try {
    if (!collection.checkoutStillValid(order.buyer, order.rows)) {
      throw new Error('账号或已选商品发生变化，请重新确认购物车')
    }
    await buyProducts(order.buyer, order.rows)
    collection.removePurchased(order.buyer, order.rows)
    if (confirmation.value === order) purchased.value = true
  } catch (error) {
    if (confirmation.value === order) {
      closeCheckout()
      ElMessage.error(error.message || '付款失败，请重新结算')
    }
  } finally {
    buying.value = false
    refreshCatalog()
  }
}

async function remove(item) {
  const index = items.value.findIndex(row => row.id === item.id)
  if (isCart.value) collection.removeFromCart(item.id)
  else collection.toggleFavorite(item)
  if (items.value.some(row => row.id === item.id)) return
  announcement.value = '已移除' + (item.product?.title || '商品')
  const remaining = items.value[index] || items.value[index - 1]
  await nextTick()
  const focusTarget = remaining ? '[data-row="' + CSS.escape(String(remaining.id)) + '"] .remove' : '.empty a'
  page.value?.querySelector(focusTarget)?.focus({ preventScroll: true })
}
</script>

<template>
  <section ref="page" class="collection-page container">
    <h1>{{ isCart ? '购物车' : '我的收藏' }}</h1>
    <nav class="tabs" aria-label="商品清单">
      <router-link to="/cart">购物车 <b>{{ collection.cartCount }}</b></router-link>
      <router-link to="/favorites">收藏 <b>{{ collection.favorites.length }}</b></router-link>
    </nav>
    <p v-if="isCart && purchased && !showConfirmation" role="status" class="purchase-success">
      购买成功 <router-link :to="{ path: '/user', query: { tab: 'purchases' } }">查看购买记录 <el-icon><ArrowRight /></el-icon></router-link>
    </p>
    <div v-if="loading" class="sheet empty" role="status">正在读取商品…</div>
    <div v-else-if="failed" class="sheet empty"><p>商品暂时无法读取</p><el-button @click="retry++">重新加载</el-button></div>
    <div v-else-if="items.length" class="sheet">
      <label v-if="isCart && available.length" class="select-all">
        <input type="checkbox" :checked="selected.length === available.length"
          :indeterminate="selected.length > 0 && selected.length < available.length"
          @change="selectAll($event.target.checked)" />
        全选
      </label>
      <TransitionGroup :key="route.path" name="listing" tag="ul" class="rows">
        <li v-for="item in items" :key="item.id" :data-row="item.id">
          <input v-if="isCart" class="select-item" type="checkbox" :aria-label="'选择' + (item.product?.title || '商品')"
            :checked="purchasable(item) && item.selected"
            :disabled="!purchasable(item)" @change="collection.setSelected(item.id, $event.target.checked)" />
          <router-link v-if="item.product" class="item" :to="'/product/' + item.id">
            <img :src="publicImage(item.product.image)" alt="" />
            <span><strong>{{ item.product.title }}</strong><small>{{ item.product.condition }} · {{ item.product.location }}</small></span>
          </router-link>
          <span v-else class="item">商品已下架</span>
          <span v-if="item.product" class="price">¥{{ money(item.product.price) }}</span>
          <small v-if="item.product?.status === '已售出'">已售出</small>
          <small v-else-if="item.product && isMyListing(user.userInfo, item.product)">我发布的商品</small>
          <div v-else-if="isCart && item.product" class="quantity">
            <button type="button" :aria-label="'减少' + item.product.title + '数量'" :disabled="item.quantity <= 1"
              @click="collection.changeQuantity(item.id, -1)"><el-icon><Minus /></el-icon></button>
            <output :aria-label="item.product.title + '数量'">{{ item.quantity }}</output>
            <button type="button" :aria-label="'增加' + item.product.title + '数量'" :disabled="item.quantity >= Number.MAX_SAFE_INTEGER"
              @click="collection.changeQuantity(item.id, 1)"><el-icon><Plus /></el-icon></button>
          </div>
          <button v-else-if="!isCart && item.product" type="button" class="add-cart"
            :disabled="collection.inCart(item.id)" @click="collection.addToCart(item.product)">
            {{ collection.inCart(item.id) ? '已在购物车' : '加入购物车' }}
          </button>
          <button class="remove" type="button" :aria-label="'移除' + (item.product?.title || '商品')" title="移除商品" @click="remove(item)"><el-icon><Delete /></el-icon></button>
        </li>
      </TransitionGroup>
      <div class="summary">
        <router-link to="/product-list">继续逛集市 <el-icon><ArrowRight /></el-icon></router-link>
        <div v-if="isCart" class="checkout">
          <span aria-live="polite">已选 {{ selectedCount }} 件，合计 <strong>¥{{ money(total) }}</strong></span>
          <el-button type="primary" :disabled="!selectedCount || buying" @click="openCheckout">{{ user.userInfo ? '去模拟结算' : '登录后购买' }}</el-button>
        </div>
      </div>
    </div>
    <div v-else class="sheet empty">
      <el-icon class="empty-icon"><component :is="isCart ? ShoppingCart : Star" /></el-icon>
      <h2>{{ isCart ? '购物车还是空的' : '还没有收藏商品' }}</h2>
      <router-link to="/product-list">去逛集市 <el-icon><ArrowRight /></el-icon></router-link>
    </div>
    <span role="status" class="sr-only">{{ announcement }}</span>
    <el-dialog :model-value="showConfirmation" title="模拟收银台" width="min(415px, calc(100% - 28px))"
      align-center :before-close="closeCheckout" :close-on-click-modal="!buying"
      :close-on-press-escape="!buying" :show-close="!buying" @opened="startPaymentTimer">
      <div v-if="confirmation" class="payment-sheet">
        <template v-if="purchased">
          <el-icon class="paid-icon" aria-hidden="true"><CircleCheckFilled /></el-icon>
          <h2 role="status">付款成功</h2>
          <p class="payment-amount">¥{{ money(confirmation.total) }}</p>
          <p>已购 {{ confirmation.count }} 件商品，记录已保存到「我买到的」。</p>
        </template>
        <template v-else>
          <p>应付金额 · 共 {{ confirmation.count }} 件</p>
          <p class="payment-amount">¥{{ money(confirmation.total) }}</p>
          <img class="payment-qr" :src="confirmation.qr" alt="模拟付款二维码" />
          <h2>{{ buying ? '正在确认订单…' : secondsLeft + ' 秒后自动完成付款' }}</h2>
          <p>演示二维码，无需转账或输入支付密码。</p>
          <details class="order-details">
            <summary>订单明细</summary>
            <ul class="order-lines">
              <li v-for="row in confirmation.rows" :key="row.product.id">
                <span>{{ row.product.title }}</span> × {{ row.quantity }}
              </li>
            </ul>
          </details>
        </template>
      </div>
      <template #footer>
        <el-button v-if="purchased" type="primary" @click="router.push({ path: '/user', query: { tab: 'purchases' } })">查看购买记录</el-button>
        <el-button :disabled="buying" @click="closeCheckout">{{ purchased ? '完成' : '取消付款' }}</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.collection-page { max-width: 1000px; min-height: 58vh; padding-block: clamp(28px, 4.5vw, 60px); }
h1, .empty h2 { font-family: var(--font-editorial); font-weight: 600; }
h1 { font-size: clamp(32px, 3.4vw, 46px); line-height: 1.35; letter-spacing: .055em; }
.tabs { display: flex; gap: 24px; margin: 16px 0 0; border-bottom: 1px solid #314157; }
a { color: #b9d9ff; text-decoration: none; }
.tabs a { font-family: var(--font-ui); letter-spacing: .03em; color: #bfcee0; padding: 10px 1px; border-bottom: 2px solid transparent; }
.tabs a.router-link-active { color: #eaf3ff; border-bottom-color: #8ab5ff; font-weight: 500; }
.tabs b, .price { font-variant-numeric: tabular-nums; }
.tabs b { padding: 2px 6px; margin-left: 2px; font-family: var(--font-price); font-size: 12px; font-weight: 600; letter-spacing: normal; border-radius: 4px; background: #213149; }
.sheet { margin-top: 18px; }
.rows { position: relative; list-style: none; margin: 0; padding: 0; }
.rows li { display: flex; align-items: center; gap: 20px; padding: 14px 0; border-bottom: 1px solid #29394e; }
.item { flex: 1; min-width: 0; display: flex; align-items: center; gap: 16px; color: #edf3fa; }
.item img { flex-shrink: 0; width: 84px; height: 76px; border-radius: 8px; object-fit: cover; background: #192538; }
.item span, .item strong { min-width: 0; overflow-wrap: anywhere; }
.item strong { font-size: 16px; font-weight: 600; line-height: 1.55; text-wrap: pretty; }
.item small { display: block; margin-top: 6px; color: #b7c7db; font-size: 13px; line-height: 1.5; }
.price, .summary strong { color: var(--price-ink); font-family: var(--font-price); font-size: 18px; font-weight: 650; font-variant-numeric: tabular-nums; }
.select-all, .summary a, .empty a { display: inline-flex; align-items: center; gap: 8px; }
.select-all { color: #bfcee3; padding-block: 5px; }
.quantity { display: inline-flex; align-items: center; gap: 7px; }
.quantity output { min-width: 2ch; text-align: center; font-variant-numeric: tabular-nums; }
input[type="checkbox"] { margin: 0; width: 17px; height: 17px; accent-color: #3884ff; }
.rows button { border: 1px solid #364b68; border-radius: 7px; background: #192b43; color: #d0dded; cursor: pointer; width: 32px; height: 32px; display: grid; place-items: center; }
.rows .add-cart { width: auto; padding-inline: 12px; }
button:disabled { opacity: .38; cursor: default; }
.rows .remove { color: #9fadc0; background: transparent; border: 0; }
.summary { display: flex; flex-wrap: wrap; gap: 14px; justify-content: space-between; align-items: center; padding: 18px 0; }
.checkout, .purchase-success { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.purchase-success { margin-top: 18px; padding: 13px 16px; background: #192d45; border-radius: 8px; }
.purchase-success a { display: inline-flex; align-items: center; gap: 4px; }
.payment-sheet { text-align: center; padding: 10px 8px 3px; }
.payment-sheet p { color: #bdcce0; line-height: 1.6; }
.payment-sheet h2 { color: #ecf5ff; font-size: 19px; margin-bottom: 5px; }
.payment-sheet .payment-amount { color: #e4fbf7; font: 650 35px/1.3 var(--font-price); margin: 3px 0 10px; overflow-wrap: anywhere; }
.payment-qr { width: min(192px, 72%); height: auto; border-radius: 10px; image-rendering: pixelated; display: block; margin: 10px auto 16px; }
.paid-icon { color: #84e1bf; font-size: 54px; margin-bottom: 12px; }
.order-details { margin-top: 16px; padding-top: 10px; border-top: 1px solid #314157; text-align: left; }
.order-details summary { color: #bccee4; cursor: pointer; }
.order-lines { list-style: none; padding: 8px 0 0; max-height: 92px; overflow-y: auto; }
.order-lines li { display: flex; justify-content: space-between; gap: 8px; padding-block: 4px; }
.order-lines li span { overflow-wrap: anywhere; }
.summary strong { font-size: 23px; margin-left: 6px; }
.empty { text-align: center; padding: 52px 16px; background: #101d30; border-radius: 12px; }
.empty-icon { font-size: 34px; color: #8caedc; }
.empty h2 { margin: 14px 0 18px; font-size: clamp(21px, 1.7vw, 24px); line-height: 1.5; letter-spacing: .04em; }
.empty a { font-family: var(--font-ui); font-weight: 500; letter-spacing: .035em; background: #285daf; color: white; padding: 10px 16px; border-radius: 7px; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (hover: hover) {
  .item:hover strong, .summary a:hover { text-decoration: underline; text-underline-offset: 3px; }
  button:hover:enabled { color: white; border-color: #7598c9; }
  .remove:hover { background: #253448; }
}
@media (prefers-reduced-motion: no-preference) {
  .listing-move { transition: transform .18s ease-out; }
  .listing-leave-active { position: absolute; width: 100%; pointer-events: none; transition: opacity .13s ease-out; }
  .listing-leave-to { opacity: 0; }
}
@media(max-width: 640px) {
  .rows li { display: grid; grid-template-columns: auto minmax(0,1fr) auto auto; gap: 9px; }
  .item { grid-column: 1 / -1; }
  .select-item + .item { grid-column: 2 / -1; }
  .item img { width: 65px; height: 60px; }
  .price { grid-column: 1 / 3; }
  .remove { justify-self: end; grid-column: 4; }
}
</style>
