<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, Headset, Promotion, UserFilled } from '@element-plus/icons-vue'
import { useUserStore } from '../stores/user'
import { publicImage } from '../assets/publicImage'
import { sellerGreeting, sellerReply } from '../api/sellerReplies'

const props = defineProps({ product: { type: Object, required: true } })
const user = useUserStore()
const router = useRouter()
const draft = ref('')
const turns = ref([])
const history = ref(null)
const pending = ref(null)
const storageUnavailable = ref(false)
let replyTimer

const suggestions = computed(() => props.product.status === '已售出'
  ? ['我想申请退货', '有问题去哪里提交凭证？', '商品原来是什么成色？']
  : ['价格还能少一点吗？', '商品成色怎么样？', '可以在哪里面交？'])
const seller = computed(() => props.product.seller)
const detail = computed(() => ({ name: 'product-detail', params: { id: props.product.id } }))
const account = computed(() => {
  const info = user.userInfo
  if (info?.username) return 'user:' + info.username
  return info?.id != null ? 'id:' + info.id : 'guest'
})
// 登录用户沿用原会话的键，游客仅在当前标签页保存。
const prefix = computed(() => 'qcdx:chat:' + JSON.stringify([account.value, String(props.product.id)]) + ':')
const storage = () => account.value === 'guest' ? sessionStorage : localStorage

function backToProduct() {
  if (router.options.history.state.back === router.resolve(detail.value).fullPath) router.back()
  else router.replace(detail.value)
}

function scrollToLatest() {
  nextTick(() => {
    if (history.value) history.value.scrollTop = history.value.scrollHeight
  })
}

function readTurn(key, value) {
  try {
    const turn = JSON.parse(value)
    if (typeof turn?.question !== 'string' || typeof turn.answer !== 'string') return null
    const time = Number(key.slice(prefix.value.length).split(':')[0])
    return { key, time, question: turn.question, answer: turn.answer }
  } catch {
    return null
  }
}

watch(prefix, () => {
  clearTimeout(replyTimer)
  pending.value = null
  draft.value = ''
  turns.value = []
  storageUnavailable.value = false
  try {
    const saved = storage()
    for (const key of Object.keys(saved).filter(key => key.startsWith(prefix.value)).sort()) {
      const turn = readTurn(key, saved.getItem(key))
      if (turn) turns.value.push(turn)
    }
  } catch {
    storageUnavailable.value = true
  }
  scrollToLatest()
}, { immediate: true, flush: 'sync' })

function syncTurn(event) {
  if (account.value === 'guest' || event.storageArea !== localStorage) return
  if (event.key === null) {
    turns.value = []
  } else if (event.key.startsWith(prefix.value)) {
    const updated = turns.value.filter(turn => turn.key !== event.key)
    const turn = readTurn(event.key, event.newValue)
    if (turn) updated.push(turn)
    turns.value = updated.sort((a, b) => a.time - b.time)
  } else return
  scrollToLatest()
}
onMounted(() => window.addEventListener('storage', syncTurn))
onUnmounted(() => {
  clearTimeout(replyTimer)
  window.removeEventListener('storage', syncTurn)
})

function send(question) {
  const text = question.trim().slice(0, 300)
  if (!text || pending.value) return
  const time = Date.now()
  const key = prefix.value + time + ':' + crypto.getRandomValues(new Uint32Array(1))[0]
  const previousQuestion = turns.value.at(-1)?.question || ''
  const turn = { question: text, answer: sellerReply(props.product, text, previousQuestion) }
  try {
    storage().setItem(key, JSON.stringify(turn))
  } catch {
    storageUnavailable.value = true
  }
  turns.value.push({ ...turn, key, time })
  draft.value = ''
  pending.value = key
  scrollToLatest()
  replyTimer = setTimeout(() => {
    pending.value = null
    scrollToLatest()
  }, 650)
}

const dateFormat = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
</script>

<template>
  <section class="conversation" aria-labelledby="seller-name">
    <header class="conversation-header">
      <button class="back-button" type="button" aria-label="返回商品详情" title="返回商品详情" @click="backToProduct">
        <el-icon><ArrowLeft /></el-icon>
      </button>
      <img class="seller-photo" :src="publicImage(seller.avatar || '/images/avatar.png')" alt="" />
      <div class="seller-identity">
        <h1 id="seller-name">{{ seller.nickname }}</h1>
        <p>{{ seller.school || '商品卖家' }}</p>
      </div>
      <span class="reply-label">自动回复</span>
      <router-link class="support-link" :to="{ name: 'platform-support', query: { product: product.id } }">
        <el-icon><Headset /></el-icon>平台客服
      </router-link>
    </header>

    <router-link class="chat-product" :to="detail">
      <img :src="publicImage(product.image)" alt="" />
      <div class="product-summary">
        <strong>{{ product.title }}</strong>
        <span class="product-meta"><b>¥{{ product.price }}</b><span>{{ product.status }}</span></span>
      </div>
      <span class="detail-link">商品详情 <el-icon><ArrowRight /></el-icon></span>
    </router-link>

    <div ref="history" class="chat-history" role="log" aria-label="聊天记录" aria-live="polite">
      <div class="message incoming">
        <img class="avatar" :src="publicImage(seller.avatar || '/images/avatar.png')" alt="" />
        <p class="bubble">{{ sellerGreeting(product) }}</p>
      </div>
      <template v-for="(turn, index) in turns" :key="turn.key">
        <p v-if="turn.time && (!index || turn.time - turns[index - 1].time >= 300000)" class="timestamp">
          {{ dateFormat.format(turn.time) }}
        </p>
        <div class="message outgoing">
          <p class="bubble">{{ turn.question }}</p>
          <img v-if="user.userInfo?.avatar" class="avatar" :src="publicImage(user.userInfo.avatar)" alt="我" />
          <span v-else class="avatar guest-avatar" aria-label="我"><el-icon><UserFilled /></el-icon></span>
        </div>
        <div class="message incoming">
          <img class="avatar" :src="publicImage(seller.avatar || '/images/avatar.png')" :alt="seller.nickname" />
          <p v-if="pending === turn.key" class="bubble typing">正在回复…</p>
          <p v-else class="bubble">{{ turn.answer }}</p>
        </div>
      </template>
    </div>

    <div class="composer">
      <div class="chat-suggestions" aria-label="快捷提问">
        <button v-for="question in suggestions" :key="question" type="button" :disabled="!!pending" @click="send(question)">
          {{ question }}
        </button>
      </div>
      <form class="chat-compose" @submit.prevent="send(draft)">
        <input v-model="draft" aria-label="聊天消息" placeholder="发消息…" maxlength="300" enterkeyhint="send"
          @keydown.enter="$event.isComposing && $event.preventDefault()" />
        <button type="submit" :disabled="!!pending || !draft.trim()">
          <el-icon><Promotion /></el-icon>发送
        </button>
      </form>
      <p v-if="storageUnavailable" role="status" class="save-note">浏览器暂时无法保存这段对话。</p>
    </div>
  </section>
</template>

<style scoped>
.conversation {
  display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto;
  width: min(100%, 800px); height: min(790px, calc(100vh - 48px)); height: min(790px, calc(100dvh - 48px));
  overflow: hidden; background: #101e30; color: #ebf3fd;
  border: 1px solid #31465e; border-radius: 20px; box-shadow: 0 16px 64px #08111d55;
}
.conversation-header { display: flex; align-items: center; gap: 12px; padding: 16px 24px; background: #15263a; }
.back-button {
  display: grid; place-items: center; flex: none; width: 36px; height: 40px; margin-left: -7px;
  border: 0; border-radius: 8px; background: transparent; color: #d7eaff; cursor: pointer; font-size: 22px;
}
.back-button:hover { background: #223a52; }
.seller-photo, .avatar { flex: none; object-fit: cover; border-radius: 12px; background: #243a52; }
.seller-photo { width: 44px; height: 44px; }
.seller-identity, .product-summary { min-width: 0; }
.seller-identity h1, .seller-identity p, .product-summary strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.seller-identity h1 { font-size: 18px; font-weight: 650; line-height: 1.4; }
.seller-identity p { margin-top: 2px; color: #b1c2d7; font-size: 12px; }
.reply-label { margin-left: auto; flex: none; padding: 3px 9px; border: 1px solid #425d70; border-radius: 12px; color: #bdd6df; font-size: 12px; }
.support-link { display: inline-flex; flex: none; align-items: center; gap: 4px; color: #acdafe; text-decoration: none; font-size: 13px; }
.support-link:hover { text-decoration: underline; text-underline-offset: 3px; }
.chat-product { display: flex; align-items: center; gap: 12px; padding: 12px 24px; border-block: 1px solid #283c51; background: #142335; color: inherit; text-decoration: none; }
.chat-product:hover .detail-link { color: #bfe8ff; }
.chat-product img { width: 52px; height: 52px; flex: none; border-radius: 9px; object-fit: cover; }
.product-summary strong { display: block; font-size: 14px; }
.product-meta, .detail-link { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #adc1d6; }
.product-meta { margin-top: 4px; }
.product-meta b { color: #a6eddf; font-size: 15px; font-variant-numeric: tabular-nums; }
.detail-link { margin-left: auto; flex: none; gap: 4px; }
.chat-history { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 20px 24px; scrollbar-width: thin; scrollbar-color: #405770 transparent; }
.message { display: flex; align-items: flex-start; gap: 9px; margin-bottom: 16px; }
.message:last-child { margin-bottom: 0; }
.avatar { width: 34px; height: 34px; border-radius: 10px; }
.guest-avatar { display: grid; place-items: center; color: #c9e3fc; }
.bubble { max-width: min(76%, 52ch); padding: 9px 13px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; }
.incoming .bubble { border-radius: 3px 13px 13px; background: #22364d; }
.outgoing { justify-content: flex-end; }
.outgoing .bubble { border-radius: 13px 3px 13px 13px; background: #285a85; color: #fff; }
.typing, .timestamp, .save-note { color: #aac0d4; font-size: 12px; }
.timestamp { margin: 4px 0 14px; text-align: center; }
.composer { padding: 14px 24px 20px; background: #152537; border-top: 1px solid #2a4056; }
.chat-suggestions { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
.chat-suggestions button { padding: 5px 9px; border: 1px solid #3b546a; border-radius: 14px; background: transparent; color: #c4d8e9; font-size: 12px; cursor: pointer; }
.chat-suggestions button:hover:enabled { background: #20384c; }
.chat-compose { display: flex; align-items: stretch; gap: 8px; }
.chat-compose input { min-width: 0; flex: 1; padding: 10px 12px; background: #0e1b2a; color: #f0f6fc; border: 1px solid #3b526a; border-radius: 11px; font-size: 16px; }
.chat-compose button { display: inline-flex; align-items: center; gap: 6px; padding: 0 15px; border: 0; border-radius: 10px; background: #8ecbff; color: #0c2337; font-weight: 600; cursor: pointer; }
.chat-compose button:disabled { background: #253e54; color: #a3b9cc; cursor: default; }
.save-note { margin-top: 7px; }

@media (max-width: 640px), (max-height: 540px) {
  .conversation { width: 100%; height: 100vh; height: 100dvh; border: 0; border-radius: 0; }
  .conversation-header { padding: max(10px, env(safe-area-inset-top)) 14px 10px; gap: 8px; }
  .chat-product { padding: 9px 14px; gap: 9px; }
  .chat-product img, .seller-photo { width: 40px; height: 40px; }
  .chat-history { padding: 16px 12px; }
  .composer { padding: 10px 12px max(12px, env(safe-area-inset-bottom)); }
}
</style>
