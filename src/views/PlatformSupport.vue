<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Headset, Tickets } from '@element-plus/icons-vue'
import { useUserStore } from '../stores/user'
import { getDetail, readMyPurchases } from '../api/index'
import { publicImage } from '../assets/publicImage'
import { supportReply } from '../api/supportReplies'
import {
  addSupportTurn, appendCasePhotos, createSupportCase, evidenceLimit, readCasePhotos,
  readSupportHistory, supportChangedKey, supportOwner,
} from '../api/supportCases'
import SupportEvidence from '../components/SupportEvidence.vue'

const route = useRoute()
const router = useRouter()
const user = useUserStore()
const owner = computed(() => supportOwner(user.userInfo))
const productId = computed(() => route.query.product ?? '')
const orderId = computed(() => route.query.order ?? '')
const scope = computed(() => JSON.stringify([productId.value, orderId.value]))
const loginLink = computed(() => ({ name: 'login', query: { redirect: route.fullPath } }))
const orders = shallowRef([])
const product = shallowRef(null)
const order = computed(() => orders.value.find(matchesOrder))
const relatedItem = computed(() => order.value?.product || product.value)
const caseList = shallowRef([])
const turns = shallowRef([])
const choices = ['如何申请退货？', '卖家和我协商不成怎么办？', '我需要准备哪些凭证？']
const categories = ['商品与描述不符', '商品质量问题', '交付或物流争议', '退款或退货争议', '商家沟通问题', '其他问题']
const visibleCases = computed(() => orderId.value || productId.value ? caseList.value.filter(c => c.scope === scope.value) : caseList.value)
const currentCase = computed(() => caseList.value.find(c => c.scope === scope.value))
const unavailable = ref('')
const busy = ref(false)
const writing = ref(false)
const loadingProblem = ref(false)
const revision = ref(0)
let generation = 0
let historyRead = 0
const message = ref('')
const chatLog = ref(null)
const formOpen = ref(false)
const selectedCase = shallowRef(null)
const issueType = ref(categories[0])
const issue = ref('')
const request = ref('')
const files = shallowRef([])
const moreFiles = shallowRef([])
const picker = ref(null)
const morePicker = ref(null)
const photos = shallowRef([])
const photosLoading = ref(false)
let photoRead = 0
const datetime = new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

function matchesOrder(row) {
  return String(row.productId) === productId.value && row.orderId === orderId.value
}
function selectOrder(event) {
  const row = orders.value[Number(event.target.value)]
  router.push({ name: 'platform-support', query: row ? { product: String(row.productId), order: row.orderId } : {} })
}
function scrollToEnd() {
  nextTick(() => { if (chatLog.value) chatLog.value.scrollTop = chatLog.value.scrollHeight })
}
function releasePhotos() {
  ++photoRead
  for (const photo of photos.value) URL.revokeObjectURL(photo.url)
  photos.value = []
}
function clearForm() {
  issueType.value = categories[0]
  issue.value = ''
  request.value = ''
  files.value = []
}
function clearContext() {
  message.value = ''
  turns.value = []
  caseList.value = []
  orders.value = []
  product.value = null
  formOpen.value = false
  selectedCase.value = null
  moreFiles.value = []
  releasePhotos()
  clearForm()
}
async function refreshHistory() {
  const current = generation
  const version = ++historyRead
  const result = await readSupportHistory(user.userInfo, scope.value)
  if (current !== generation || version !== historyRead) return
  caseList.value = result.cases
  turns.value = result.turns
  scrollToEnd()
}

watch([owner, scope, revision], async (_, previous) => {
  const current = ++generation
  const sameContext = previous?.[0] === owner.value && previous?.[1] === scope.value
  if (!sameContext) clearContext()
  unavailable.value = ''
  busy.value = true
  writing.value = false
  loadingProblem.value = false
  try {
    if (user.userInfo) {
      const rows = await readMyPurchases(user.userInfo)
      if (current !== generation) return
      orders.value = rows
    }
    if (orderId.value && !order.value) {
      unavailable.value = owner.value ? '当前账号未找到这笔购买记录。' : '请先登录购买该商品的账号，查看订单会话。'
      return
    }
    if (productId.value && !orderId.value) {
      if (typeof productId.value !== 'string' || !/^(?:local-)?[1-9]\d*$/.test(productId.value)) {
        unavailable.value = '该商品不存在。'
        return
      }
      const result = await getDetail(productId.value)
      if (current !== generation) return
      product.value = result.data
      if (!result.data) { unavailable.value = '该商品已下架。'; return }
    }
    if (user.userInfo) await refreshHistory()
  } catch {
    if (current === generation) {
      loadingProblem.value = true
      unavailable.value = '暂时无法读取客服资料。'
    }
  } finally {
    if (current === generation) busy.value = false
  }
}, { immediate: true, flush: 'sync' })

// 刷新订单状态时保持正在填写的材料和当前会话。
async function refreshOrders() {
  const current = generation
  if (!user.userInfo || busy.value) return
  try {
    const result = await readMyPurchases(user.userInfo)
    if (current !== generation) return
    orders.value = result
    if (orderId.value && !order.value) revision.value++
  } catch { /* 提交之前会再次验证订单。 */ }
}
function syncStorage(event) {
  if (event.key === supportChangedKey && owner.value && !busy.value && !unavailable.value) {
    refreshHistory().catch(() => {})
  }
}
onMounted(() => {
  window.addEventListener('storage', syncStorage)
  window.addEventListener('qcdx:market-change', refreshOrders)
})
onUnmounted(() => {
  generation++
  releasePhotos()
  window.removeEventListener('storage', syncStorage)
  window.removeEventListener('qcdx:market-change', refreshOrders)
})

async function send(text) {
  const question = text.trim().slice(0, 500)
  if (!question || busy.value || writing.value || unavailable.value) return
  const current = generation
  const ticket = currentCase.value
  const recentQuestions = turns.value.slice(-4).map(t => t.question)
  const answer = supportReply(question, {
    product: relatedItem.value, order: order.value, hasCase: !!ticket, caseId: ticket?.id,
    caseStatus: ticket?.status, evidenceCount: ticket?.evidenceCount || 0, issueText: ticket?.issue, caseRequest: ticket?.request,
    previousQuestion: recentQuestions.at(-1), recentQuestions,
  })
  const turn = { id: crypto.randomUUID(), time: Date.now(), question, answer }
  writing.value = true
  try {
    if (user.userInfo) {
      await addSupportTurn(user.userInfo, scope.value, turn)
      if (current !== generation) return
      await refreshHistory()
    } else {
      turns.value = [...turns.value, turn]
      scrollToEnd()
    }
    if (current === generation) message.value = ''
  } catch {
    if (current === generation) ElMessage.error('消息保存失败，请检查浏览器存储后重试')
  } finally {
    if (current === generation) writing.value = false
  }
}

async function showCase(ticket) {
  selectedCase.value = ticket
  moreFiles.value = []
  releasePhotos()
  const version = photoRead
  photosLoading.value = true
  try {
    const result = await readCasePhotos(user.userInfo, ticket.id)
    if (version === photoRead && selectedCase.value?.id === ticket.id) {
      photos.value = result.map(p => ({ id: p.id, name: p.name, url: URL.createObjectURL(p.blob) }))
    }
  } catch {
    if (version === photoRead) ElMessage.error('凭证暂时无法读取，可关闭后重试')
  } finally {
    if (version === photoRead) photosLoading.value = false
  }
}
function closeCase() {
  selectedCase.value = null
  moreFiles.value = []
  releasePhotos()
}
async function submit() {
  if (!issue.value.trim() || !request.value.trim() || writing.value || busy.value || unavailable.value || picker.value?.selecting) return
  const current = generation
  writing.value = true
  try {
    const account = user.userInfo
    if (orderId.value && !(await readMyPurchases(account)).some(matchesOrder)) throw new Error('未找到本账号的订单，请重新选择')
    if (current !== generation) return
    const ticket = await createSupportCase(account, scope.value, {
      orderId: orderId.value, productId: productId.value, productTitle: relatedItem.value?.title || '',
      type: issueType.value, issue: issue.value.trim(), request: request.value.trim(),
    }, [...files.value])
    if (current !== generation) return
    caseList.value = [ticket, ...caseList.value.filter(c => c.id !== ticket.id)]
    formOpen.value = false
    clearForm()
    ElMessage.success('纠纷工单已登记')
    await showCase(ticket)
  } catch (error) {
    if (current === generation) ElMessage.error(error instanceof DOMException ? '保存失败，请检查浏览器存储空间' : error.message)
  } finally {
    if (current === generation) writing.value = false
  }
}
async function supplement() {
  if (writing.value || !moreFiles.value.length || !selectedCase.value || morePicker.value?.selecting) return
  const current = generation
  writing.value = true
  try {
    const ticket = await appendCasePhotos(user.userInfo, selectedCase.value.id, [...moreFiles.value])
    if (current !== generation) return
    caseList.value = caseList.value.map(c => c.id === ticket.id ? ticket : c)
    await showCase(ticket)
    if (current === generation) ElMessage.success('凭证已补充')
  } catch (error) {
    if (current === generation) ElMessage.error(error instanceof DOMException ? '凭证保存失败，请重试' : error.message)
  } finally {
    if (current === generation) writing.value = false
  }
}
</script>

<template>
  <section class="support-page container" aria-labelledby="support-heading">
    <header class="page-title"><el-icon><Headset /></el-icon><h1 id="support-heading">平台客服</h1></header>
    <div class="support-layout">
      <section class="conversation" aria-label="客服咨询">
        <header class="chat-heading"><strong>交易与售后咨询</strong><span>自动回复</span></header>
        <div v-if="busy || unavailable" class="state" role="status">
          <p>{{ busy ? '正在读取会话…' : unavailable }}</p>
          <template v-if="!busy">
            <el-button v-if="loadingProblem" @click="revision++">重新加载</el-button>
            <router-link v-if="!owner && orderId" :to="loginLink">登录查看</router-link>
            <router-link v-if="orderId || productId" :to="{ name: 'platform-support' }">进入普通咨询</router-link>
          </template>
        </div>
        <template v-else>
          <div v-if="relatedItem" class="context-card">
            <img :src="publicImage(relatedItem.image)" alt="" />
            <div><strong>{{ relatedItem.title }}</strong><small>{{ order ? '已关联我的购买记录' : '商品咨询' }}</small></div>
          </div>
          <div ref="chatLog" class="chat-log" role="log" aria-label="客服对话">
            <div class="reply"><small>平台客服</small><p>你好，遇到什么交易问题了？可以说说经过和你希望怎样处理。</p></div>
            <template v-for="turn in turns" :key="turn.id">
              <div class="question"><small>我</small><p>{{ turn.question }}</p></div>
              <div class="reply"><small>平台客服</small><p>{{ turn.answer }}</p></div>
            </template>
          </div>
          <div class="chat-bottom">
            <div class="suggestions"><button v-for="q in choices" :key="q" type="button" :disabled="writing" @click="send(q)">{{ q }}</button></div>
            <form class="message-form" @submit.prevent="send(message)">
              <input v-model="message" aria-label="向平台客服提问" placeholder="描述你的问题…" maxlength="500" enterkeyhint="send" />
              <el-button native-type="submit" type="primary" :disabled="!message.trim() || writing">发送</el-button>
            </form>
          </div>
        </template>
      </section>
      <aside class="service-panel">
        <h2><el-icon><Tickets /></el-icon>纠纷与工单</h2>
        <label v-if="orders.length" class="order-picker">关联交易
          <select :value="orders.findIndex(matchesOrder)" @change="selectOrder">
            <option value="-1">普通咨询</option>
            <option v-for="(row, i) in orders" :key="row.orderId + ':' + row.productId" :value="i">
              {{ row.product.title }} · {{ datetime.format(new Date(row.purchasedAt)) }}
            </option>
          </select>
        </label>
        <p>与卖家协商遇到困难时，可登记经过、诉求和图片凭证。</p>
        <el-button v-if="owner" type="primary" :disabled="busy || !!unavailable" @click="formOpen = true">提交纠纷反馈</el-button>
        <router-link v-else class="login-link" :to="loginLink">登录后提交纠纷反馈</router-link>
        <p class="notice">实训模拟，工单与凭证保存在当前浏览器。</p>
        <template v-if="owner && !busy && !unavailable">
          <h3>{{ productId ? '本次交易工单' : '我的工单' }}</h3>
          <ul v-if="visibleCases.length" class="case-list">
            <li v-for="ticket in visibleCases" :key="ticket.id">
              <button type="button" @click="showCase(ticket)"><strong>{{ ticket.type }}</strong><span>{{ ticket.status }}</span>
                <small>{{ ticket.productTitle || '普通咨询' }} · {{ datetime.format(ticket.time) }}</small>
              </button>
            </li>
          </ul>
          <p v-else>暂无工单</p>
        </template>
      </aside>
    </div>

    <el-dialog v-model="formOpen" title="提交纠纷反馈" width="min(510px, calc(100% - 24px))" :close-on-click-modal="false" :show-close="!writing" :close-on-press-escape="!writing" destroy-on-close>
      <form v-if="formOpen" class="case-form" @submit.prevent="submit">
        <label>问题类型<select v-model="issueType" required><option v-for="type in categories" :key="type">{{ type }}</option></select></label>
        <label>商家或交易问题<textarea v-model="issue" rows="3" maxlength="1000" required placeholder="涉及哪个商家或商品？发生了什么？" /></label>
        <label>我的诉求<textarea v-model="request" rows="2" maxlength="500" required placeholder="例如，希望核实商品描述并协助退货。" /></label>
        <div><strong>图片凭证（选填）</strong><SupportEvidence ref="picker" v-model="files" :disabled="writing" /></div>
        <div class="actions"><el-button :disabled="writing" @click="formOpen = false">取消</el-button>
          <el-button native-type="submit" type="primary" :loading="writing" :disabled="picker?.selecting || !issue.trim() || !request.trim()">提交工单</el-button></div>
      </form>
    </el-dialog>
    <el-dialog :model-value="!!selectedCase" title="工单详情" width="min(510px, calc(100% - 24px))" :close-on-click-modal="!writing" :close-on-press-escape="!writing" :show-close="!writing" @update:model-value="closeCase" destroy-on-close>
      <div v-if="selectedCase" class="case-detail">
        <dl>
          <dt>工单状态</dt><dd>{{ selectedCase.status }} · {{ datetime.format(selectedCase.time) }}</dd>
          <dt>工单号</dt><dd>{{ selectedCase.id }}</dd>
          <template v-if="selectedCase.productTitle"><dt>关联商品</dt><dd>{{ selectedCase.productTitle }}</dd></template>
          <template v-if="selectedCase.orderId"><dt>订单号</dt><dd>{{ selectedCase.orderId }}</dd></template>
          <dt>问题类型</dt><dd>{{ selectedCase.type }}</dd><dt>商家或交易问题</dt><dd>{{ selectedCase.issue }}</dd>
          <dt>我的诉求</dt><dd>{{ selectedCase.request }}</dd>
        </dl>
        <h3>已提交凭证（{{ selectedCase.evidenceCount }}）</h3>
        <p v-if="photosLoading">正在读取凭证…</p>
        <div v-else-if="photos.length" class="saved-photos">
          <el-image v-for="(photo, i) in photos" :key="photo.id" :src="photo.url" :alt="photo.name" fit="cover"
            :preview-src-list="photos.map(p => p.url)" :initial-index="i" preview-teleported />
        </div>
        <template v-if="selectedCase.evidenceCount < evidenceLimit">
          <SupportEvidence ref="morePicker" v-model="moreFiles" :limit="evidenceLimit - selectedCase.evidenceCount" :disabled="writing" />
          <el-button type="primary" :loading="writing" :disabled="!moreFiles.length || morePicker?.selecting" @click="supplement">补充凭证</el-button>
        </template>
      </div>
    </el-dialog>
  </section>
</template>

<style scoped>
.support-page { max-width: 1120px; margin: 0 auto; padding-block: clamp(24px, 4vw, 48px); }
.page-title, .service-panel h2, .chat-heading, .context-card, .message-form, .actions { display: flex; align-items: center; gap: 10px; }
.page-title { margin-bottom: 18px; color: #eaf6ff; }
.page-title > .el-icon { color: #9fdcff; font-size: 26px; }
h1 { font-size: clamp(26px, 3vw, 36px); line-height: 1.3; }
.support-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(240px, .41fr); align-items: start; gap: 16px; }
.conversation, .service-panel { min-width: 0; border: 1px solid #304963; border-radius: 14px; background: #122135; }
.conversation { display: flex; flex-direction: column; overflow: hidden; }
.chat-heading, .context-card, .chat-bottom { padding: 14px 18px; background: #16283d; }
.chat-heading { justify-content: space-between; border-bottom: 1px solid #2b425c; font-size: 16px; }
.chat-heading span, .case-list span { border: 1px solid #476376; color: #b7daca; font-size: 12px; padding: 2px 6px; border-radius: 6px; }
.context-card { padding-block: 9px; border-bottom: 1px solid #293f59; }
.context-card img { width: 40px; height: 40px; object-fit: cover; border-radius: 7px; }
.context-card small, .case-list small { display: block; margin-top: 3px; color: #a9bdd1; font-size: 12px; }
.chat-log { height: clamp(240px, 46vh, 450px); overflow-y: auto; padding: 18px; display: flex; flex-direction: column; gap: 12px; scrollbar-width: thin; }
.chat-log > div { max-width: min(88%, 58ch); padding: 9px 13px; overflow-wrap: anywhere; }
.reply { align-self: flex-start; border-radius: 3px 12px 12px; background: #22364d; }
.question { align-self: flex-end; border-radius: 12px 3px 12px 12px; background: #23517b; }
.chat-log small { font-size: 12px; color: #b3cde4; }
.chat-log p { white-space: pre-line; line-height: 1.65; }
.chat-bottom { border-top: 1px solid #2b425c; }
.suggestions { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 8px; }
.suggestions button { color: #bedbf3; background: transparent; border: 1px solid #405971; border-radius: 13px; padding: 4px 8px; font-size: 12px; cursor: pointer; }
input, select, textarea { min-width: 0; box-sizing: border-box; padding: 8px 10px; border: 1px solid #405875; background: #0f1d2e; border-radius: 7px; color: #e7f3ff; font: inherit; }
.message-form input { flex: 1; }
.service-panel { padding: 18px; }
.service-panel h2 { font-size: 18px; margin-bottom: 9px; }
.service-panel h3 { font-size: 16px; border-top: 1px solid #2d4157; padding-top: 12px; margin: 15px 0 8px; }
.service-panel p, .case-detail p { color: #b6c9dc; line-height: 1.6; margin: 8px 0; }
.service-panel .notice { font-size: 12px; margin-bottom: 0; }
.login-link, .state a { color: #a7dcff; }
.case-list { padding: 0; margin: 0; list-style: none; }
.case-list button { width: 100%; cursor: pointer; padding: 8px 0; display: grid; grid-template-columns: 1fr auto; align-items: start; gap: 2px 6px; text-align: start; border: 0; background: transparent; color: inherit; }
.case-list small { grid-column: 1 / -1; }
.case-list strong, .context-card strong { overflow-wrap: anywhere; }
.case-form, .case-form label, .order-picker { display: grid; gap: 6px; }
.case-form { gap: 14px; }.case-form textarea { resize: vertical; }.case-form strong { display: block; margin-bottom: 5px; }
.actions { justify-content: flex-end; }.actions .el-button { margin: 0; }
.case-detail dl { display: grid; grid-template-columns: minmax(70px, auto) minmax(0, 1fr); gap: 7px 10px; margin: 0 0 14px; }
.case-detail dt { color: #a8bbcf; }.case-detail dd { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.case-detail h3 { font-size: 15px; margin-bottom: 8px; }
.case-detail .el-button { margin-top: 10px; }
.saved-photos { display: flex; flex-wrap: wrap; gap: 8px; padding-bottom: 10px; }
.saved-photos .el-image { width: 70px; height: 65px; border-radius: 7px; }
.state { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; min-height: 170px; padding: 24px; }
@media (max-width: 730px) { .support-layout { grid-template-columns: minmax(0, 1fr); }.chat-log { padding: 12px; }.chat-heading, .chat-bottom { padding: 12px; } }
</style>
