<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import ProductChat from '../components/ProductChat.vue'
import { getDetail } from '../api/index'

const props = defineProps({ id: { type: String, required: true } })
const product = ref(null)
const revision = ref(0)
const loading = ref(true)
const failed = ref(false)
const reload = () => { revision.value++ }

watch([() => props.id, revision], async ([id], [previousId], onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  if (id !== previousId) product.value = null
  loading.value = !product.value
  failed.value = false
  try {
    const result = await getDetail(id)
    if (current) product.value = result.data
  } catch (error) {
    if (current) {
      product.value = null
      failed.value = error.message !== '商品不存在'
    }
  } finally {
    if (current) loading.value = false
  }
}, { immediate: true })

onMounted(() => window.addEventListener('qcdx:market-change', reload))
onUnmounted(() => window.removeEventListener('qcdx:market-change', reload))
</script>

<template>
  <div class="conversation-page">
    <ProductChat v-if="product" :key="id" :product="product" />
    <section v-else class="chat-state" role="status">
      <p>{{ loading ? '正在打开会话…' : failed ? '会话暂时无法加载' : '这件商品已下架或不存在' }}</p>
      <template v-if="!loading">
        <el-button v-if="failed" @click="reload">重新加载</el-button>
        <router-link to="/product-list">返回商品集市</router-link>
      </template>
    </section>
  </div>
</template>

<style scoped>
.conversation-page {
  min-height: 100vh; min-height: 100dvh; padding: 24px;
  display: grid; place-items: center;
  background: radial-gradient(ellipse at 50% 0, #1b314a, #101a29 68%);
}
.chat-state { display: flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap; }
.chat-state a { color: #a5d8ff; }
@media (max-width: 640px), (max-height: 540px) {
  .conversation-page { padding: 0; }
}
</style>
