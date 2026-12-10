<script setup>
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Box, ShoppingBag } from '@element-plus/icons-vue'
import SoldStamp from '../components/SoldStamp.vue'
import { deleteMyPurchase, deletePublishedProduct, readMyListings, readMyPurchases, returnPurchase, returnReasons } from '../api/index'
import { publicImage } from '../assets/publicImage'
import { useUserStore } from '../stores/user'

const user = useUserStore()
const route = useRoute()
const isPurchases = computed(() => route.query.tab === 'purchases')
const deleteLabel = computed(() => isPurchases.value ? '删除购买记录' : '删除商品')
const rows = shallowRef([])
const loading = ref(false)
const failed = ref(false)
const pendingDeletion = shallowRef(null)
const deleting = ref(false)
const pendingReturn = shallowRef(null)
const reason = ref('')
const note = ref('')
const returning = ref(false)
const revision = ref(0)
const reload = () => { revision.value++ }
onMounted(() => window.addEventListener('qcdx:market-change', reload))
onUnmounted(() => window.removeEventListener('qcdx:market-change', reload))

watch([() => user.userInfo, isPurchases], () => {
  pendingDeletion.value = null
  pendingReturn.value = null
}, { flush: 'sync' })

async function confirmDeletion() {
  const row = pendingDeletion.value
  if (!row || deleting.value) return
  deleting.value = true
  try {
    const purchase = isPurchases.value
    if (purchase) await deleteMyPurchase(user.userInfo, row.product.id, row.orderId)
    else await deletePublishedProduct(user.userInfo, row.product.id)
    if (pendingDeletion.value === row) ElMessage.success(purchase ? '购买记录已删除' : '商品已删除')
  } catch (error) {
    if (pendingDeletion.value === row) ElMessage.error(error.message || '删除失败，请重试')
    reload()
  } finally {
    pendingDeletion.value = null
    deleting.value = false
  }
}

function openReturn(row) {
  reason.value = ''
  note.value = ''
  pendingReturn.value = row
}

async function submitReturn() {
  const row = pendingReturn.value
  if (!row || returning.value) return
  returning.value = true
  try {
    const changed = await returnPurchase(user.userInfo, row.orderId, row.product.id, reason.value, note.value)
    if (pendingReturn.value === row) {
      pendingReturn.value = null
      ElMessage.success(changed ? '退货审核通过，商品已重新上架' : '这笔退货已处理')
    }
  } catch (error) {
    if (pendingReturn.value === row) ElMessage.error(error.message || '退货申请未完成，请重试')
  } finally {
    returning.value = false
  }
}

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
        orderId: line.orderId,
        returnInfo: line.returnInfo,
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
              <span class="thumbnail">
                <img :src="publicImage(row.product.image)" alt="" loading="lazy" />
                <SoldStamp v-if="!isPurchases && row.product.status === '已售出'" aria-hidden="true" />
              </span>
              <span class="product-copy">
                <strong>{{ row.product.title }}</strong>
                <small>{{ isPurchases ? '成交时间' : '发布时间' }} · {{ row.time }}</small>
                <small v-if="row.returnInfo" class="return-result">
                  已退货 · {{ row.returnInfo.reason }} · 模拟退款 ¥{{ money.format(row.total) }}
                </small>
              </span>
            </router-link>
            <div class="amount">
              <strong>¥{{ money.format(row.price) }}</strong>
              <span v-if="isPurchases"> × {{ row.quantity }}</span>
              <small v-if="isPurchases">小计 ¥{{ money.format(row.total) }}</small>
              <small v-else>{{ row.product.status }}</small>
              <div class="record-actions">
                <button v-if="isPurchases && !row.returnInfo" type="button" class="return-action" @click="openReturn(row)">申请退货</button>
                <router-link class="support-action" :to="{ name: 'platform-support', query: { product: row.product.id, order: row.orderId } }">平台客服</router-link>
                <button v-if="isPurchases || row.product.status === '在售'" type="button" class="remove-listing"
                  :aria-label="deleteLabel + '：' + row.product.title" :disabled="deleting" @click="pendingDeletion = row">
                  {{ deleteLabel }}
                </button>
              </div>
            </div>
          </li>
        </ul>
        <div v-else class="state">
          <el-icon><component :is="isPurchases ? ShoppingBag : Box" /></el-icon>
          <h2>{{ isPurchases ? '暂无购买记录' : '还没有发布商品' }}</h2>
          <router-link class="action" :to="isPurchases ? '/product-list' : '/publish'">{{ isPurchases ? '去逛集市' : '发布商品' }}</router-link>
        </div>
      </section>
      <el-dialog :model-value="!!pendingDeletion" :title="deleteLabel" width="min(420px, calc(100% - 32px))"
        :show-close="!deleting" :close-on-click-modal="!deleting" :close-on-press-escape="!deleting"
        @update:model-value="pendingDeletion = null">
        <template v-if="pendingDeletion">
          <p v-if="isPurchases">确定从“我买到的”中删除「{{ pendingDeletion.product.title }}」的记录吗？{{ pendingDeletion.returnInfo ? '' : '删除后，这笔订单将无法在个人中心申请退货。' }}</p>
          <p v-else>确定删除「{{ pendingDeletion.product.title }}」吗？删除后将从集市和你的发布记录中移除。</p>
        </template>
        <template #footer>
          <el-button :disabled="deleting" @click="pendingDeletion = null">取消</el-button>
          <el-button type="danger" :loading="deleting" @click="confirmDeletion">确认删除</el-button>
        </template>
      </el-dialog>
      <el-dialog :model-value="!!pendingReturn" title="申请退货" width="min(440px, calc(100% - 28px))"
        :show-close="!returning" :close-on-click-modal="!returning" :close-on-press-escape="!returning"
        @update:model-value="pendingReturn = null">
        <form v-if="pendingReturn" id="return-request" class="return-form" @submit.prevent="submitReturn">
          <strong>{{ pendingReturn.product.title }} × {{ pendingReturn.quantity }}</strong>
          <p>本次模拟退款 <b>¥{{ money.format(pendingReturn.total) }}</b>。本地审核通过后，商品会重新上架。</p>
          <label for="return-reason">退货原因</label>
          <select id="return-reason" v-model="reason" required>
            <option disabled value="">请选择原因</option>
            <option v-for="item in returnReasons" :key="item" :value="item">{{ item }}</option>
          </select>
          <label for="return-note">补充说明{{ reason === '其他原因' ? '（必填）' : '（选填）' }}</label>
          <textarea id="return-note" v-model="note" maxlength="300" rows="3" :required="reason === '其他原因'" />
        </form>
        <template #footer>
          <el-button :disabled="returning" @click="pendingReturn = null">取消</el-button>
          <el-button type="primary" native-type="submit" form="return-request" :loading="returning"
            :disabled="!reason || (reason === '其他原因' && !note.trim())">提交模拟审核</el-button>
        </template>
      </el-dialog>
    </template>
    <div v-else class="state">
      <p>登录后可以查看自己的商品和交易记录</p>
      <router-link class="action" :to="{ path: '/login', query: { redirect: route.fullPath } }">去登录</router-link>
    </div>
  </section>
</template>

<style scoped>
.user-center { max-width: 1000px; min-height: 58vh; padding-block: clamp(28px, 4.5vw, 60px); }
h1 { font-size: clamp(30px, 3.4vw, 44px); line-height: 1.25; letter-spacing: var(--heading-tracking); }
.identity { display: flex; align-items: center; gap: 15px; margin: 20px 0 14px; padding: 20px; border: 1px solid #31445f; border-radius: 12px; background: linear-gradient(110deg, #1c324e, #152337); }
.identity .el-avatar { flex-shrink: 0; }
.identity h2 { font-size: 20px; line-height: 1.4; overflow-wrap: anywhere; }
.identity div { min-width: 0; overflow-wrap: anywhere; }
.identity p, .product small, .amount small { color: #b7c5d8; margin-top: 5px; }
a { color: inherit; text-decoration: none; }
.record-tabs { display: flex; gap: 24px; border-bottom: 1px solid #314157; }
.record-tabs a { padding: 12px 1px; border-bottom: 2px solid transparent; color: #adbed5; }
.record-tabs .active { color: #eaf3ff; border-color: #8ab5ff; font-weight: 600; }
.records { margin-top: 16px; }
.record-list { padding: 0; list-style: none; }
.record-list li { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding-block: 14px; border-bottom: 1px solid #29394e; }
.product { min-width: 0; display: flex; align-items: center; gap: 15px; }
.product-copy { min-width: 0; overflow-wrap: anywhere; }
.thumbnail { position: relative; flex-shrink: 0; width: 84px; height: 76px; overflow: hidden; border-radius: 8px; background: #192538; }
.thumbnail img { display: block; width: 100%; height: 100%; object-fit: cover; }
.thumbnail :deep(.sold-seal) { width: 62%; border-width: 2px; }
.thumbnail :deep(.sold-seal strong) { font-size: 13px; letter-spacing: .03em; text-indent: 0; border-width: 1px; white-space: nowrap; }
.product-copy strong { font-size: 16px; font-weight: 600; line-height: 1.55; text-wrap: pretty; }
.product:hover .product-copy strong { text-decoration: underline; }
.product small, .amount small { display: block; font-size: 13px; line-height: 1.5; font-variant-numeric: tabular-nums; }
.amount { flex-shrink: 0; text-align: right; font-variant-numeric: tabular-nums; }
.amount > strong { color: var(--price-ink); font-family: var(--font-price); font-size: 18px; }
.amount span { color: #b7c5d8; }
.record-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 7px; margin-top: 8px; }
.record-actions button, .support-action { padding: 4px 8px; border: 1px solid #496784; border-radius: 5px; background: transparent; color: #c9ddf7; font: inherit; font-size: 13px; cursor: pointer; }
.record-actions .return-action { color: #a6eddf; border-color: #406b6c; }
.record-actions .remove-listing { color: #ffb5bf; border-color: #784652; }
.product .return-result { color: #a6eddf; }
.return-form { display: grid; gap: 9px; }
.return-form strong { overflow-wrap: anywhere; }
.return-form p { color: #b6c8de; line-height: 1.6; margin-bottom: 5px; }
.return-form b { color: #b2efdf; white-space: nowrap; }
.return-form select, .return-form textarea { width: 100%; border: 1px solid #49637e; border-radius: 7px; background: #101d2e; color: #edf5ff; padding: 9px; font: inherit; }
.remove-listing:hover, .remove-listing:focus-visible { background: #482b36; }
.state { margin-top: 16px; padding: 46px 16px; border-radius: 12px; background: #101d30; text-align: center; }
.state .el-icon { font-size: 34px; color: #8caedc; }
.state h2 { font-size: 19px; margin-top: 12px; }
.action { display: inline-block; padding: 10px 16px; border-radius: 7px; background: #285daf; color: white; }
.state .action, .state button { margin-top: 16px; }
@media (max-width: 600px) {
  .identity { padding: 16px; }
  .product { gap: 10px; }
  .thumbnail { width: 60px; height: 60px; }
  .thumbnail :deep(.sold-seal) { width: 70%; }
  .thumbnail :deep(.sold-seal strong) { font-size: 12px; }
  .record-list li { flex-wrap: wrap; }
  .product { flex: 1 1 192px; }
  .amount { margin-left: auto; }
}
</style>
