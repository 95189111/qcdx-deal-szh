<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowRight, Delete, Minus, Plus, ShoppingCart, Star } from '@element-plus/icons-vue'
import { publicImage } from '../assets/publicImage'
import { useCollectionStore } from '../stores/collection'
import { getList } from '../api/index'

const route = useRoute()
const collection = useCollectionStore()
const isCart = computed(() => route.name === 'cart')
const records = computed(() => isCart.value ? collection.cart : collection.favorites)
const catalog = ref(new Map())
const loading = ref(false)
const failed = ref(false)
const retry = ref(0)
watch([() => JSON.stringify(records.value.map(row => row.id)), retry], async (_, __, onCleanup) => {
  loading.value = false
  failed.value = false
  if (records.value.every(row => catalog.value.has(row.id))) return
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

const items = computed(() => records.value.map(row => ({ ...row, product: catalog.value.get(row.id) })))
const available = computed(() => items.value.filter(row => row.product && row.product.status !== '已售出'))
const selected = computed(() => available.value.filter(row => row.selected))
const selectedCount = computed(() => selected.value.reduce((sum, row) => sum + row.quantity, 0))
const total = computed(() => selected.value.reduce((cents, row) => cents + Math.round(row.product.price * 100) * row.quantity, 0) / 100)
function selectAll(checked) {
  available.value.forEach(row => collection.setSelected(row.id, checked))
}
const money = value => Number(value).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
const page = ref(null)
const announcement = ref('')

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
            :checked="!!item.product && item.product.status !== '已售出' && item.selected"
            :disabled="!item.product || item.product.status === '已售出'" @change="collection.setSelected(item.id, $event.target.checked)" />
          <router-link v-if="item.product" class="item" :to="'/product/' + item.id">
            <img :src="publicImage(item.product.image)" alt="" />
            <span><strong>{{ item.product.title }}</strong><small>{{ item.product.condition }} · {{ item.product.location }}</small></span>
          </router-link>
          <span v-else class="item">商品已下架</span>
          <span v-if="item.product" class="price">¥{{ money(item.product.price) }}</span>
          <small v-if="item.product?.status === '已售出'">已售出</small>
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
        <span v-if="isCart" aria-live="polite">已选 {{ selectedCount }} 件，合计 <strong>¥{{ money(total) }}</strong></span>
      </div>
    </div>
    <div v-else class="sheet empty">
      <el-icon class="empty-icon"><component :is="isCart ? ShoppingCart : Star" /></el-icon>
      <h2>{{ isCart ? '购物车还是空的' : '还没有收藏商品' }}</h2>
      <router-link to="/product-list">去逛集市 <el-icon><ArrowRight /></el-icon></router-link>
    </div>
    <span role="status" class="sr-only">{{ announcement }}</span>
  </section>
</template>

<style scoped>
.collection-page { max-width: 1000px; min-height: 58vh; padding-block: clamp(28px, 4.5vw, 60px); }
h1 { font-size: clamp(27px, 3vw, 38px); line-height: 1.3; letter-spacing: -.035em; }
.tabs { display: flex; gap: 24px; margin: 16px 0 0; border-bottom: 1px solid #314157; }
a { color: #b9d9ff; text-decoration: none; }
.tabs a { color: #aebcd0; padding: 10px 1px; border-bottom: 2px solid transparent; }
.tabs a.router-link-active { color: #eaf3ff; border-bottom-color: #8ab5ff; }
.tabs b, .price { font-variant-numeric: tabular-nums; }
.tabs b { padding: 2px 6px; margin-left: 2px; font-size: 11px; border-radius: 4px; background: #213149; }
.sheet { margin-top: 18px; }
.rows { position: relative; list-style: none; margin: 0; padding: 0; }
.rows li { display: flex; align-items: center; gap: 20px; padding: 14px 0; border-bottom: 1px solid #29394e; }
.item { flex: 1; min-width: 0; display: flex; align-items: center; gap: 16px; color: #edf3fa; }
.item img { flex-shrink: 0; width: 84px; height: 76px; border-radius: 8px; object-fit: cover; background: #192538; }
.item span, .item strong { min-width: 0; overflow-wrap: anywhere; }
.item strong { font-size: 16px; font-weight: 630; }
.item small { display: block; margin-top: 6px; color: #adbbce; }
.price, .summary strong { color: #f3f7ff; font-size: 17px; font-weight: 660; }
.select-all, .summary a, .empty a { display: inline-flex; align-items: center; gap: 8px; }
.select-all { color: #bfcee3; padding-block: 5px; }
.quantity { display: inline-flex; align-items: center; gap: 7px; }
.quantity output { min-width: 2ch; text-align: center; font-variant-numeric: tabular-nums; }
input[type="checkbox"] { margin: 0; width: 17px; height: 17px; accent-color: #3884ff; }
.rows button { border: 1px solid #364b68; border-radius: 7px; background: #192b43; color: #d0dded; cursor: pointer; width: 32px; height: 32px; display: grid; place-items: center; }
.rows .add-cart { width: auto; padding-inline: 12px; }
button:disabled { opacity: .38; cursor: default; }
.rows .remove { color: #9fadc0; background: transparent; border: 0; }
.summary { display: flex; justify-content: space-between; align-items: center; padding: 18px 0; }
.summary strong { font-size: 21px; margin-left: 6px; }
.empty { text-align: center; padding: 52px 16px; background: #101d30; border-radius: 12px; }
.empty-icon { font-size: 34px; color: #8caedc; }
.empty h2 { margin: 14px 0 18px; font-size: 19px; }
.empty a { background: #285daf; color: white; padding: 10px 16px; border-radius: 7px; }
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
