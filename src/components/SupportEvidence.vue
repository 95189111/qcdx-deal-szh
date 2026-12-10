<script setup>
import { onUnmounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { evidenceBytes, evidenceLimit, evidenceTypes } from '../api/supportCases'

const files = defineModel({ type: Array, required: true })
const props = defineProps({ limit: { type: Number, default: evidenceLimit }, disabled: Boolean })
const selecting = ref(false)
defineExpose({ selecting })
const previews = ref([])
let active = true
watch(files, (value, _, onCleanup) => {
  const urls = value.map(file => URL.createObjectURL(file))
  previews.value = urls
  onCleanup(() => urls.forEach(url => URL.revokeObjectURL(url)))
}, { immediate: true })
onUnmounted(() => { active = false })

async function selectFiles(event) {
  const choices = [...event.target.files]
  event.target.value = ''
  if (!choices.length || selecting.value) return
  if (choices.length + files.value.length > props.limit) {
    ElMessage.warning('可再选择 ' + Math.max(0, props.limit - files.value.length) + ' 张图片')
    return
  }
  selecting.value = true
  try {
    for (const file of choices) {
      if (!evidenceTypes.includes(file.type) || !file.size || file.size > evidenceBytes) {
        throw new Error('请选择 5 MB 以内的 JPG、PNG 或 WebP 图片')
      }
      const url = URL.createObjectURL(file)
      try {
        const image = new Image()
        image.src = url
        await image.decode()
      } catch {
        throw new Error('图片无法读取，请重新选择')
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    if (active && !props.disabled) files.value = [...files.value, ...choices]
  } catch (error) {
    if (active) ElMessage.warning(error.message)
  } finally {
    selecting.value = false
  }
}
</script>

<template>
  <div class="evidence-picker">
    <p>每个工单最多 4 张，每张不超过 5 MB，支持 JPG、PNG、WebP。</p>
    <label v-if="files.length < limit" class="pick">
      {{ selecting ? '正在读取图片…' : '选择图片' }}
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple :disabled="disabled || selecting" @change="selectFiles" />
    </label>
    <ul v-if="files.length" class="previews">
      <li v-for="(file, index) in files" :key="previews[index]">
        <el-image :src="previews[index]" :alt="file.name" fit="cover" :preview-src-list="previews" :initial-index="index" preview-teleported />
        <button type="button" :disabled="disabled" :aria-label="'移除 ' + file.name" @click="files = files.filter((_, i) => i !== index)">移除</button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.evidence-picker p { margin: 0 0 8px; color: #acbfd3; font-size: 12px; }
.pick { position: relative; display: inline-block; padding: 6px 12px; border: 1px dashed #6485a6; border-radius: 7px; color: #c7e5ff; }
.pick input { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; }
.pick:focus-within { outline: 2px solid #a1d9ff; }
.previews { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; margin: 10px 0 0; padding: 0; }
.previews li { display: grid; justify-items: center; }
.el-image { width: 64px; height: 58px; border-radius: 6px; }
button { background: transparent; color: #b2dcff; border: 0; cursor: pointer; padding: 3px; }
</style>
