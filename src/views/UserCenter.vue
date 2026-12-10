<script setup>
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Box, ShoppingBag } from '@element-plus/icons-vue'
import { readMyListings, readMyPurchases } from '../api/index'
import { publicImage } from '../assets/publicImage'
import { useUserStore } from '../stores/user'

const user = useUserStore()
const route = useRoute()
const isPurchases = computed(() => route.query.tab === 'purchases')
const rows = shallowRef([])
const loading = ref(false)
const failed = ref(false)
const revision = ref(0)
const reload = () => { revision.value++ }
onMounted(() => window.addEventListener('qcdx:market-change', reload))
onUnmounted(() => window.removeEventListener('qcdx:market-change', reload))

const money = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const dateTime = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
})

watch([() => user.userInfo, isPurchases, revision], async ([account, purchases], _, onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  rows.value = []
  failed.value = false
  loading.value = !!account
  if (!account) return

  try {
    const records = purchases ? await readMyPurchases(account) : await readMyListings(account)
    if (!current) return
    rows.value = purchases
      ? records.map(line => ({
        key: line.orderId + ':' + line.productId,
        product: line.product,
        price: line.unitPrice,
        quantity: line.quantity,
        total: line.total,
        time: dateTime.format(new Date(line.purchasedAt)),
      }))
      : records.map(product => ({ key: product.id, product, price: product.price, time: product.publishTime }))
  } catch {
    if (current) failed.value = true
  } finally {
    if (current) loading.value = false
  }
}, { immediate: true, flush: 'sync' })
</script>

<template>
  <section class="user-center container" aria-labelledby="account-heading">
    <h1 id="account-heading">个人中心</h1>
    <template v-if="user.userInfo">
      <header class="identity">
        <el-avatar :size="56" :src="publicImage(user.userInfo.avatar || '/images/avatar.png')" />
        <div>
          <h2>{{ user.userInfo.nickname || user.userInfo.username }}</h2>
          <p v-if="user.userInfo.school">{{ user.userInfo.school }}</p>
        </div>
      </header>

      <nav class="record-tabs" aria-label="我的交易记录">
        <router-link to="/user" :class="{ active: !isPurchases }" :aria-current-value="!isPurchases ? 'page' : 'false'">我发布的</router-link>
        <router-link :to="{ path: '/user', query: { tab: 'purchases' } }"
          :class="{ active: isPurchases }" :aria-current-value="isPurchases ? 'page' : 'false'">我买到的</router-link>
      </nav>
      <section class="records" :aria-label="isPurchases ? '我买到的' : '我发布的'" :aria-busy="loading">
        <div v-if="loading" class="state" role="status">正在读取记录…</div>
        <div v-else-if="failed" class="state">
          <p>暂时无法读取记录</p><el-button @click="reload">重新加载</el-button>
        </div>
        <ul v-else-if="rows.length" class="record-list">
          <li v-for="row in rows" :key="row.key">
            <router-link class="product" :to="'/product/' + row.product.id">
              <img :src="publicImage(row.product.image)" alt="" loading="lazy" />
              <span>
                <strong>{{ row.product.title }}</strong>
                <small>{{ isPurchases ? '成交时间' : '发布时间' }} · {{ row.time }}</small>
              </span>
            </router-link>
            <div class="amount">
              <strong>¥{{ money.format(row.price) }}</strong>
              <span v-if="isPurchases"> × {{ row.quantity }}</span>
              <small v-if="isPurchases">小计 ¥{{ money.format(row.total) }}</small>
              <small v-else>{{ row.product.status }}</small>
            </div>
          </li>
        </ul>
        <div v-else class="state">
          <el-icon><component :is="isPurchases ? ShoppingBag : Box" /></el-icon>
          <h2>{{ isPurchases ? '还没有买到商品' : '还没有发布商品' }}</h2>
          <router-link class="action" :to="isPurchases ? '/product-list' : '/publish'">{{ isPurchases ? '去逛集市' : '发布商品' }}</router-link>
        </div>
      </section>
    </template>
    <div v-else class="state">
      <p>登录后可以查看自己的商品和交易记录</p>
      <router-link class="action" :to="{ path: '/login', query: { redirect: route.fullPath } }">去登录</router-link>
    </div>
  </section>
</template>

<style scoped>
.user-center { max-width: 1000px; min-height: 58vh; padding-block: clamp(28px, 4.5vw, 60px); }
h1 { font-size: clamp(27px, 3vw, 38px); letter-spacing: -.035em; }
.identity { display: flex; align-items: center; gap: 15px; margin: 20px 0 14px; padding: 20px; border: 1px solid #31445f; border-radius: 12px; background: linear-gradient(110deg, #1c324e, #152337); }
.identity .el-avatar { flex-shrink: 0; }
.identity h2 { font-size: 20px; overflow-wrap: anywhere; }
.identity p, .product small, .amount small { color: #b7c5d8; margin-top: 5px; }
a { color: inherit; text-decoration: none; }
.record-tabs { display: flex; gap: 24px; border-bottom: 1px solid #314157; }
.record-tabs a { padding: 12px 1px; border-bottom: 2px solid transparent; color: #adbed5; }
.record-tabs .active { color: #eaf3ff; border-color: #8ab5ff; }
.records { margin-top: 16px; }
.record-list { padding: 0; list-style: none; }
.record-list li { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding-block: 14px; border-bottom: 1px solid #29394e; }
.product { min-width: 0; display: flex; align-items: center; gap: 15px; }
.product span { min-width: 0; overflow-wrap: anywhere; }
.product img { flex-shrink: 0; width: 84px; height: 76px; object-fit: cover; border-radius: 8px; background: #192538; }
.product strong { font-size: 16px; }
.product:hover strong { text-decoration: underline; }
.product small, .amount small { display: block; font-size: 13px; }
.amount { flex-shrink: 0; text-align: right; font-variant-numeric: tabular-nums; }
.amount span { color: #b7c5d8; }
.state { margin-top: 16px; padding: 46px 16px; border-radius: 12px; background: #101d30; text-align: center; }
.state .el-icon { font-size: 34px; color: #8caedc; }
.state h2 { font-size: 19px; margin-top: 12px; }
.action { display: inline-block; padding: 10px 16px; border-radius: 7px; background: #285daf; color: white; }
.state .action, .state button { margin-top: 16px; }
@media (max-width: 600px) {
  .identity { padding: 16px; }
  .product { gap: 10px; }
  .product img { width: 60px; height: 60px; }
  .record-list li { flex-wrap: wrap; }
  .product { flex: 1 1 192px; }
  .amount { margin-left: auto; }
}
</style>
