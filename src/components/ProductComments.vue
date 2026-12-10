<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { requireMarketAccount } from '../api/publishedProducts'
import { useUserStore } from '../stores/user'

const props = defineProps({ product: { type: Object, required: true } })
const route = useRoute()
const user = useUserStore()
const draft = ref('')
const savedComments = ref([])
const limit = 300
const keyPrefix = computed(() => 'qcdx:comment:' + encodeURIComponent(props.product.id) + ':')

const questions = {
  '数码产品': ['阿扬', '方便补一张接口和边角的近照吗？想看看日常使用的痕迹。'],
  '数码配件': ['阿扬', '能带自己的设备过来试一下兼容性吗？'],
  '图书教材': ['一页书', '可以拍一下版权页吗？想核对一下老师要求的版本。'],
  '交通工具': ['山茶', '想当面看看，交接的时候可以先试一下吗？'],
  '生活用品': ['林同学', '想看看实物大小，方便补一张和日常物品对比的照片吗？'],
  '服饰鞋包': ['栗子', '方便量一下具体尺寸吗？想和自己平时用的对比一下。'],
}
const examples = computed(() => {
  const [name, text] = questions[props.product.category] || ['阿扬', '想看一下实物细节，方便再拍张近照吗？']
  return [
    { id: 'sample-price', name: '小满', text: '标价 ' + props.product.price + ' 元有点超预算了，如果我来校内自取，可以少一点吗？', sample: true },
    { id: 'sample-detail', name, text, sample: true },
  ]
})
const comments = computed(() => [...savedComments.value, ...examples.value])
const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })

function loadComments() {
  const rows = []
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(keyPrefix.value)) continue
      try {
        const row = JSON.parse(localStorage.getItem(key))
        if (typeof row?.name === 'string' && typeof row.text === 'string' && Number.isFinite(Date.parse(row.time))) {
          rows.push({ id: key, name: row.name, text: row.text, time: row.time })
        }
      } catch { /* 忽略单条损坏的留言。 */ }
    }
  } catch { /* 无法读取本地存储时，仍可浏览示例评论。 */ }
  savedComments.value = rows.sort((a, b) => b.time.localeCompare(a.time))
}

function publish() {
  const text = draft.value.trim()
  if (!text || text.length > limit) return
  try {
    const account = requireMarketAccount(user.userInfo, '发表评论')
    const time = new Date().toISOString()
    const name = account.nickname || account.username
    // 每条留言独立存储，两个标签页同时发表时都能保留。
    const key = keyPrefix.value + time + ':' + Math.random().toString(36).slice(2)
    localStorage.setItem(key, JSON.stringify({ name, text, time }))
  } catch (error) {
    ElMessage.error(error instanceof DOMException ? '评论保存失败，请检查浏览器存储后重试' : error.message)
    return
  }
  draft.value = ''
  loadComments()
  ElMessage.success('评论已发表')
}

watch(keyPrefix, () => { draft.value = ''; loadComments() }, { immediate: true })
watch(() => user.userInfo?.id ?? user.userInfo?.username, () => { draft.value = '' })

function syncComments(event) {
  if (event.storageArea === localStorage && (event.key === null || event.key.startsWith(keyPrefix.value))) {
    loadComments()
  }
}
onMounted(() => window.addEventListener('storage', syncComments))
onUnmounted(() => window.removeEventListener('storage', syncComments))
</script>

<template>
  <section class="product-comments" aria-labelledby="comments-heading">
    <header class="comments-head">
      <h2 id="comments-heading">商品评论</h2>
      <span>{{ comments.length }} 条</span>
    </header>

    <form v-if="user.userInfo" class="composer" @submit.prevent="publish">
      <label for="comment-text">写评论</label>
      <textarea id="comment-text" v-model="draft" :maxlength="limit" rows="2"
        placeholder="关于价格、成色或当面交易，你想问些什么？" />
      <div class="composer-actions">
        <span>评论保存在当前浏览器</span>
        <span class="counter">{{ draft.length }} / {{ limit }}</span>
        <el-button type="primary" native-type="submit" :disabled="!draft.trim()">发表评论</el-button>
      </div>
    </form>
    <p v-else class="login-prompt">
      <router-link :to="{ name: 'login', query: { redirect: route.fullPath } }">登录</router-link> 后可以参与评论
    </p>

    <ul class="comments-list">
      <li v-for="comment in comments" :key="comment.id">
        <span class="avatar" aria-hidden="true">{{ Array.from(comment.name)[0] }}</span>
        <div class="comment-body">
          <div class="comment-byline">
            <strong>{{ comment.name }}</strong>
            <span v-if="comment.sample" class="sample">示例评论</span>
            <time v-else :datetime="comment.time">{{ dateFormat.format(new Date(comment.time)) }}</time>
          </div>
          <p>{{ comment.text }}</p>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.product-comments {
  margin-top: 22px; padding: clamp(16px, 2.2vw, 26px);
  border: 1px solid #2d486d; border-radius: 14px; background: #122033;
}
.comments-head, .comment-byline, .composer-actions { display: flex; align-items: center; gap: 10px; }
.comments-head { margin-bottom: 16px; }
.comments-head h2 { font-size: 19px; color: #e6f6ff; letter-spacing: var(--heading-tracking); }
.comments-head span, .comment-byline time, .composer-actions span { font-size: 12px; color: #abc0da; }
.composer { display: grid; gap: 8px; }
.composer label { font-weight: 600; }
.composer textarea {
  width: 100%; min-height: 66px; resize: vertical; padding: 10px 12px; line-height: 1.65;
  border: 1px solid #3b5679; border-radius: 9px; background: #101c2d; color: #ecf4ff;
}
.composer textarea::placeholder { color: #9bafc8; }
.composer-actions { flex-wrap: wrap; }
.counter { margin-left: auto; font-variant-numeric: tabular-nums; }
.login-prompt { color: #b7c9e0; }
.login-prompt a { color: #9dd8ff; text-underline-offset: 3px; }
.comments-list { list-style: none; margin-top: 18px; padding: 0; }
.comments-list li { display: flex; align-items: flex-start; gap: 12px; border-top: 1px solid #2c415d; padding: 15px 0; }
.comments-list li:last-child { padding-bottom: 0; }
.avatar {
  flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%;
  color: #c4e4ff; background: #204563; font-weight: 600;
}
.comments-list li:nth-child(even) .avatar { color: #e2daff; background: #403d61; }
.comment-body { min-width: 0; overflow-wrap: anywhere; }
.comment-byline { flex-wrap: wrap; gap: 8px; }
.comment-byline strong { color: #eef4ff; }
.sample { padding: 1px 6px; border: 1px solid #486079; border-radius: 4px; font-size: 11px; color: #bacee6; }
.comment-body p { margin-top: 5px; white-space: pre-wrap; line-height: 1.7; color: #d7e4f5; }
</style>
