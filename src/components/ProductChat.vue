<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useUserStore } from '../stores/user'
import { publicImage } from '../assets/publicImage'

const props = defineProps({ product: { type: Object, required: true } })
const open = defineModel({ type: Boolean, default: false })
const user = useUserStore()
const draft = ref('')
const turns = ref([])
const history = ref(null)
const storageUnavailable = ref(false)
const suggestions = ['价格还能少一点吗？', '商品成色怎么样？', '可以在哪里面交？']

const scope = computed(() => {
  const info = user.userInfo
  const account = info?.username ? 'user:' + info.username : info?.id != null ? 'id:' + info.id : null
  return account && 'qcdx:chat:' + JSON.stringify([account, String(props.product.id)]) + ':'
})

function scrollToLatest() {
  nextTick(() => {
    if (history.value) history.value.scrollTop = history.value.scrollHeight
  })
}

watch([scope, () => props.product.id], () => {
  draft.value = ''
  turns.value = []
  storageUnavailable.value = false
  if (!scope.value) return
  try {
    for (const key of Object.keys(localStorage).filter(key => key.startsWith(scope.value)).sort()) {
      const turn = readTurn(localStorage.getItem(key))
      if (turn) turns.value.push({ ...turn, key })
    }
  } catch {
    storageUnavailable.value = true
  }
  scrollToLatest()
}, { immediate: true, flush: 'sync' })

function readTurn(value) {
  try {
    const turn = JSON.parse(value)
    return typeof turn?.question === 'string' && typeof turn.answer === 'string' ? turn : null
  } catch {
    return null
  }
}

function syncTurn(event) {
  if (!scope.value || event.storageArea !== localStorage) return
  if (event.key === null) {
    turns.value = []
    return
  }
  if (!event.key.startsWith(scope.value)) return
  const turn = readTurn(event.newValue)
  turns.value = turns.value.filter(item => item.key !== event.key)
  if (turn) turns.value.push({ ...turn, key: event.key })
  scrollToLatest()
}
onMounted(() => window.addEventListener('storage', syncTurn))
onUnmounted(() => window.removeEventListener('storage', syncTurn))

function answerQuestion(question) {
  const { title, price, description, location, condition, status } = props.product
  if (status === '已售出') return '这件商品已经售出。你可以到商品集市看看同类商品。'
  if (/包邮|快递|邮寄|运费|发货/.test(question)) {
    return '商品页登记的交易地点是“' + location + '”。是否支持邮寄、运费多少，需要由卖家确认。'
  }
  if (/哪[里儿]|地点|位置|自提|面交|取货|见面|校区|在哪/.test(question)) {
    return '这件商品的交易地点是“' + location + '”。面交的具体时间和碰面位置还需要和卖家约定。'
  }
  const offer = question.match(/(?:预算|出价|能出)\s*[¥￥]?\s*(\d+(?:\.\d+)?)/)
    || question.match(/(\d+(?:\.\d+)?)\s*(?:元|块)?\s*(?:行|可以|能卖|出吗|收吗|怎么样)/)
  if (offer) return '你出的价格是 ¥' + offer[1] + '，商品标价是 ¥' + price + '。我能帮你对比价格，实际成交价还需要卖家确认。'
  if (/价格|多少[钱元]|便宜|贵|少[点一]|优惠|刀|议价|折扣|最低|[\d一二两三四五六七八九十百千]+\s*[元块]|^\s*\d+\s*[吗？?]?\s*$/.test(question)) {
    return '“' + title + '”现在标价 ¥' + price + '。你可以提出心里的价格，能否优惠要由卖家决定。'
  }
  if (/成色|几成|新旧|划痕|磨损|瑕疵|用过|多久|配件|电池|配置|型号|描述|介绍|详情|尺寸|大小|功能|质量/.test(question)) {
    return '标注的成色是“' + condition + '”。' + (description ? '卖家描述：' + description : '更详细的使用情况还需要向卖家确认。')
  }
  if (/还在|有货|卖[了掉]|在售|可以买/.test(question)) return '这件商品目前在售，标价 ¥' + price + '。'
  if (/谢谢|感谢/.test(question)) return '不客气，有关这件商品的其他问题也可以继续问。'
  if (/你好|您好|在吗|哈[啰喽]|hello/i.test(question)) return '你好！你正在看“' + title + '”，想先了解价格、成色，还是交易地点？'
  return '商品页里还没有这个问题的具体说明。你可以问我这件商品的标价、成色或面交地点。'
}

function send(question) {
  const text = question.trim().slice(0, 300)
  if (!text) return
  const key = (scope.value || '') + Date.now() + ':' + crypto.getRandomValues(new Uint32Array(1))[0]
  const turn = { question: text, answer: answerQuestion(text) }
  if (scope.value) {
    try {
      localStorage.setItem(key, JSON.stringify(turn))
    } catch {
      storageUnavailable.value = true
    }
  }
  turns.value.push({ ...turn, key })
  draft.value = ''
  scrollToLatest()
}
</script>

<template>
  <el-dialog
    v-model="open" title="售前咨询" class="product-chat-dialog"
    width="min(440px, calc(100% - 24px))" align-center append-to-body
    @opened="scrollToLatest"
  >
    <div class="chat-product">
      <img :src="publicImage(product.image)" alt="" />
      <div>
        <strong>{{ product.title }}</strong>
        <span>¥{{ product.price }} · {{ product.seller.nickname }}</span>
      </div>
    </div>
    <div ref="history" class="chat-history" role="log" aria-label="售前对话" aria-live="polite">
      <div class="chat-bubble assistant">
        <small>模拟售前助手</small>
        <p>你好！我可以根据商品页，帮你查价格、成色和交易地点。</p>
      </div>
      <template v-for="turn in turns" :key="turn.key">
        <div class="chat-bubble buyer"><small>我</small><p>{{ turn.question }}</p></div>
        <div class="chat-bubble assistant"><small>模拟售前助手</small><p>{{ turn.answer }}</p></div>
      </template>
    </div>
    <div class="chat-suggestions" aria-label="常见问题">
      <button v-for="question in suggestions" :key="question" type="button" @click="send(question)">
        {{ question }}
      </button>
    </div>
    <form class="chat-compose" @submit.prevent="send(draft)">
      <input v-model="draft" aria-label="咨询内容" placeholder="输入想问的问题…" maxlength="300" enterkeyhint="send" />
      <el-button type="primary" native-type="submit" :disabled="!draft.trim()">发送</el-button>
    </form>
    <p v-if="storageUnavailable" role="status" class="save-note">浏览器存储不可用，对话仅在本次页面中保留。</p>
  </el-dialog>
</template>

<style scoped>
.chat-product { display: flex; align-items: center; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
.chat-product img { width: 48px; height: 48px; flex: none; border-radius: 9px; object-fit: cover; }
.chat-product strong, .chat-product span { display: block; overflow-wrap: anywhere; }
.chat-product strong { color: var(--ink); }
.chat-product span, .save-note { margin-top: 4px; color: #a6bada; font-size: 13px; }
.chat-history { display: flex; flex-direction: column; gap: 12px; height: min(32dvh, 300px); overflow-y: auto; padding: 14px 4px 14px 0; }
.chat-bubble { max-width: 88%; padding: 9px 13px; border-radius: 12px; line-height: 1.6; overflow-wrap: anywhere; }
.chat-bubble small { display: block; margin-bottom: 2px; font-size: 12px; }
.chat-bubble p { margin: 0; white-space: pre-wrap; }
.assistant { align-self: flex-start; background: #192f48; color: #edf6ff; border-bottom-left-radius: 3px; }
.assistant small { color: #a6d1ee; }
.buyer { align-self: flex-end; background: #214b7a; color: white; border-bottom-right-radius: 3px; }
.buyer small { color: #d1e5ff; }
.chat-suggestions { display: flex; gap: 6px; flex-wrap: wrap; margin: 8px 0; }
.chat-suggestions button { padding: 5px 9px; border: 1px solid #3f5b7b; border-radius: 12px; background: #142942; color: #c8e4ff; font-size: 12px; cursor: pointer; }
.chat-suggestions button:hover { border-color: #94caff; }
.chat-compose { display: flex; gap: 8px; }
.chat-compose input { min-width: 0; flex: 1; padding: 7px 11px; border: 1px solid #466381; background: #0b1b2c; border-radius: 7px; color: var(--ink); }
.chat-compose .el-button { align-self: stretch; height: auto; }
</style>
