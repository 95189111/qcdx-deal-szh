<template>
  <div class="publish-product-page">
    <div class="container">
      <div class="page-header">
        <h1>发布商品</h1>
      </div>

      <div class="publish-layout">
        <div class="publish-form-card">
          <el-form
            ref="formRef"
            :model="form"
            :rules="rules"
            label-position="top"
            :disabled="busy"
            novalidate
            @submit.prevent="handleSubmit"
            class="publish-form"
          >
            <el-form-item label="商品标题" prop="title">
              <el-input
                v-model="form.title"
                placeholder="请输入商品标题"
                maxlength="50"
                show-word-limit
              />
            </el-form-item>

            <el-form-item label="商品分类" prop="category">
              <el-select v-model="form.category" placeholder="请选择商品分类">
                <el-option v-for="category in productCategories" :key="category" :label="category" :value="category" />
              </el-select>
            </el-form-item>

            <el-form-item label="商品成色" prop="condition">
              <el-radio-group v-model="form.condition">
                <el-radio value="全新">全新</el-radio>
                <el-radio value="九成新">九成新</el-radio>
                <el-radio value="八成新">八成新</el-radio>
                <el-radio value="七成新">七成新</el-radio>
                <el-radio value="六成新及以下">六成新及以下</el-radio>
              </el-radio-group>
            </el-form-item>

            <el-form-item class="half-field" label="出售价格" prop="price">
              <el-input-number
                v-model="form.price"
                :min="0"
                :precision="2"
                :step="10"
                controls-position="right"
              />
              <span class="unit">元</span>
            </el-form-item>

            <el-form-item class="half-field" label="原价" prop="originalPrice">
              <el-input-number
                v-model="form.originalPrice"
                :min="0"
                :precision="2"
                :step="10"
                controls-position="right"
              />
              <span class="unit">元</span>
            </el-form-item>

            <el-form-item label="交易地点" prop="location">
              <el-input v-model="form.location" placeholder="请输入交易地点" />
            </el-form-item>

            <el-form-item label="商品描述" prop="description">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="6"
                placeholder="请详细描述商品的品牌、型号、购买时间、使用情况等信息"
                maxlength="500"
                show-word-limit
              />
            </el-form-item>

            <el-form-item label="商品图片" prop="images">
              <div class="upload-container">
                <el-upload
                  ref="uploadRef"
                  v-model:file-list="uploadFiles"
                  accept="image/*"
                  action="#"
                  list-type="picture-card"
                  :auto-upload="false"
                  multiple
                  :limit="5"
                  :on-exceed="handleExceed"
                  :on-change="handleFileChange"
                  :on-remove="handleFileRemove"
                  :on-preview="handlePictureCardPreview"
                >
                  <el-icon><Plus /></el-icon>
                </el-upload>
              </div>
              <div class="upload-tip">最多上传5张图片，单张不超过5MB</div>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" size="large" :loading="busy" native-type="submit">
                发布商品
              </el-button>
              <el-button size="large" @click="handleReset">重置</el-button>
              <router-link v-if="publishedId" class="published-link" :to="'/product/' + publishedId">
                查看刚发布的商品
              </router-link>
            </el-form-item>
          </el-form>
        </div>

        <aside class="draft-preview" aria-labelledby="preview-heading">
          <header class="preview-heading">
            <h2 id="preview-heading">商品预览</h2>
            <span><el-icon aria-hidden="true"><Picture /></el-icon>{{ uploadFiles.length }} / 5 张</span>
          </header>
          <div class="preview-image">
            <button
              v-if="uploadFiles[0]?.url"
              type="button"
              class="inspect-cover"
              aria-label="放大查看商品封面"
              @click="handlePictureCardPreview(uploadFiles[0])"
            >
              <img :src="uploadFiles[0].url" :alt="form.title || '商品封面'" />
              <el-icon class="zoom-icon"><ZoomIn /></el-icon>
            </button>
            <div v-else class="empty-cover">
              <el-icon aria-hidden="true"><Picture /></el-icon>
              <p>首张图片将作为封面</p>
            </div>
            <span v-if="form.condition" class="preview-condition">{{ form.condition }}</span>
          </div>
          <div class="preview-copy">
            <span v-if="form.category" class="preview-category">{{ form.category }}</span>
            <h3>{{ form.title || '待填写商品标题' }}</h3>
            <div class="preview-price">
              <strong v-if="Number.isFinite(form.price)">¥{{ form.price }}</strong>
              <span v-else>待填写售价</span>
              <del v-if="Number.isFinite(form.originalPrice)">¥{{ form.originalPrice }}</del>
            </div>
            <p v-if="form.description" class="preview-description">{{ form.description }}</p>
            <div v-if="form.location" class="preview-location">
              <el-icon aria-hidden="true"><Location /></el-icon>{{ form.location }}
            </div>
          </div>
        </aside>
      </div>
    </div>

    <!-- 图片预览对话框 -->
    <el-dialog v-model="dialogVisible" title="图片预览" width="min(640px, 92vw)">
      <img :src="dialogImageUrl" alt="预览图片" style="width: 100%" />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Location, Picture, Plus, ZoomIn } from '@element-plus/icons-vue'
import { publish } from '../api/index'
import { productCategories } from '../api/productCategories'
import { useUserStore } from '../stores/user'

const busy = ref(false)
const user = useUserStore()
const router = useRouter()
const publishedId = ref(null)

// 表单、图片上传器、图片预览url、预览图层开关响应式数据对象
const formRef = ref(null)
const uploadRef = ref(null)
const uploadFiles = ref([])
const dialogImageUrl = ref('')
const dialogVisible = ref(false)

// 表单响应式数据对象
const form = reactive({
  title: '',
  category: '',
  condition: '',
  price: undefined,
  originalPrice: undefined,
  location: '',
  description: '',
  images: [],
})

// 表单校验规则配置
const rules = {
  title: [
    { required: true, message: '请输入商品标题', trigger: 'blur' },
    { min: 5, max: 50, message: '标题长度为5-50个字符', trigger: 'blur' },
  ],
  category: [{ required: true, message: '请选择商品分类', trigger: 'change' }],
  condition: [{ required: true, message: '请选择商品成色', trigger: 'change' }],
  price: [{ required: true, message: '请输入出售价格', trigger: 'blur' }],
  originalPrice: [{ required: true, message: '请输入原价', trigger: 'blur' }],
  location: [{ required: true, message: '请输入交易地点', trigger: 'blur' }],
  description: [
    { required: true, message: '请输入商品描述', trigger: 'blur' },
    { min: 10, message: '描述至少10个字符', trigger: 'blur' },
  ],
}

// 图片上传器修改图片、删除图片的回调事件(把图片url回写到form里)
const handleFileChange = (file, fileList) => {
  if (!file.raw.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
    uploadRef.value.handleRemove(file)
    ElMessage.warning('请选择不超过5MB的图片')
    return
  }
  form.images = fileList.map((f) => f.url)
}
const handleFileRemove = (file, fileList) => {
  form.images = fileList.map((f) => f.url)
}

const handleExceed = () => ElMessage.warning('最多上传5张图片')

// 预览图片回调事件(打开图片预览图层)
const handlePictureCardPreview = (uploadFile) => {
  dialogImageUrl.value = uploadFile.url
  dialogVisible.value = true
}

// 提交按钮回调函数
const handleSubmit = async () => {
  if (busy.value) return
  const seller = user.userInfo
  if (!seller) {
    router.replace({ name: 'login', query: { redirect: '/publish' } })
    return
  }
  busy.value = true
  try {
    if (!await formRef.value.validate().catch(() => false)) return
    if (!form.images.length) {
      ElMessage.warning('请上传至少一张商品图片')
      return
    }
    const result = await publish({ ...form, images: uploadFiles.value.map(file => file.raw), seller })
    handleReset()
    publishedId.value = result.data.id
    ElMessage.success('商品发布成功')
  } catch {
    // 接口错误由响应拦截器提示。
  } finally {
    busy.value = false
  }
}

// 重置按钮回调函数
const handleReset = () => {
  formRef.value.resetFields()
  form.images = []
  dialogVisible.value = false
  dialogImageUrl.value = ''
  // handleRemove 同时释放上传器为每张图片创建的本地预览地址。
  for (const file of uploadFiles.value) {
    uploadRef.value.handleRemove(file)
  }
}
</script>

<style lang="less" scoped>
.publish-product-page { padding: clamp(28px,4vw,56px) 0 64px; }
.publish-layout {
  display: grid;
  grid-template-columns: minmax(0,1.65fr) minmax(270px,.85fr);
  gap: clamp(18px,3vw,42px);
  align-items: start;
}
.draft-preview {
  position: sticky;
  top: 98px;
  overflow: hidden;
  border: 1px solid #36577b;
  border-radius: 18px;
  color: #eaf5ff;
  background: #142337;
}
.preview-heading, .preview-heading span, .preview-location, .preview-price {
  display: flex;
  align-items: center;
}
.preview-heading { justify-content: space-between; gap: 12px; padding: 17px 22px; }
.preview-heading h2 { font-size: 18px; line-height: 1.4; }
.preview-heading span {
  gap: 7px; font-size: 12px; color: #9cd8ff; font-variant-numeric: tabular-nums;
}
.preview-image {
  position: relative; isolation: isolate; overflow: hidden; aspect-ratio: 16 / 11;
  border-block: 1px solid #335577;
  background: #0e1926;
}
.inspect-cover, .empty-cover { width: 100%; height: 100%; }
.inspect-cover { display: block; border: 0; padding: 0; background: transparent; cursor: zoom-in; }
.inspect-cover:focus-visible { outline-offset: -4px; }
.inspect-cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
.zoom-icon {
  position: absolute; right: 18px; bottom: 18px; width: 30px; height: 30px;
  border: 1px solid #93c3ef88; border-radius: 7px; color: white; background: #07162cda;
}
.empty-cover {
  display: grid; place-content: center; justify-items: center; gap: 12px;
  color: #a5bddb; font-size: 13px;
}
.empty-cover .el-icon {
  display: grid; place-items: center; width: 66px; height: 66px;
  border: 1px solid #4982c6; border-radius: 18px; color: #91d9ff;
  background: #1b2c41;
  font-size: 28px;
}
.preview-condition {
  position: absolute; left: 18px; top: 18px; padding: 4px 9px; border-radius: 6px;
  background: #10233eea; border: 1px solid #74ccee88; color: #bfeeff; font-size: 12px; pointer-events: none;
}
.preview-copy { padding: 22px; overflow-wrap: anywhere; }
.preview-category { display: block; font-size: 12px; color: #8cc9fa; margin-bottom: 6px; }
.preview-copy h3 { font-size: clamp(18px,2vw,23px); line-height: 1.45; text-wrap: pretty; }
.preview-price { flex-wrap: wrap; gap: 4px 12px; margin-top: 12px; color: #aac2df; font-variant-numeric: tabular-nums; }
.preview-price strong { color: var(--price-ink); font-family: var(--font-price); font-size: 28px; line-height: 1.25; }
.preview-price del { color: #9caec6; }
.preview-description {
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden;
  margin-top: 13px; white-space: pre-line; font-size: 14px; line-height: 1.75; color: #c6d7ed;
}
.preview-location { gap: 6px; margin-top: 14px; padding-top: 13px; border-top: 1px solid #2b405d; color: #bcd4e9; font-size: 13px; }
@media (max-width: 860px) {
  .publish-layout { grid-template-columns: minmax(0,1fr); }
  .draft-preview { position: static; }
  .preview-image { aspect-ratio: 16 / 8; }
}
.page-header { margin-bottom: 24px; }
.page-header h1 { color: #f1f7ff; font-size: clamp(30px,3.4vw,44px); line-height: 1.25; letter-spacing: var(--heading-tracking); }
.publish-form-card {
  position: relative; padding: clamp(20px,4vw,44px);
  border: 1px solid #345378; border-radius: 18px;
  background: #111f31;
}
.publish-form {
  display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); column-gap: 24px;
  .el-form-item { grid-column: 1 / -1; min-width: 0; margin-bottom: 24px; }
  .half-field { grid-column: span 1; }
  .el-form-item:last-child { padding-top: 20px; margin: 0; border-top: 1px solid #2a4363; }
  :deep(.el-form-item__label) { color: #deecfc; font-size: 15px; font-weight: 600; line-height: 1.5; }
  :deep(.el-textarea__inner) { line-height: 1.7; }
  :deep(.el-input__wrapper), :deep(.el-select__wrapper), :deep(.el-textarea__inner) {
    min-height: 42px; border-radius: 7px; background-color: #07162c;
  }
  :deep(.el-radio-group) { gap: 5px 20px; }
  :deep(.el-radio) { margin-right: 0; }
  .el-input-number { width: min(200px,calc(100% - 26px)); }
  .unit { color: #adc5e3; margin-left: 8px; }
  .el-button { border-radius: 8px; }
}
.upload-container { width: 100%; }
.published-link { margin-left: 12px; color: #9cd8ff; }
.upload-container :deep(.el-upload--picture-card) {
  --el-upload-picture-card-size: 108px;
  border-radius: 11px; color: #91d5ff; border-color: #4f80ad;
  background: #152538;
  &:hover { border-color: #86d9ff; background-color: #18365c; }
}
.upload-container :deep(.el-upload-list--picture-card) { --el-upload-list-picture-card-size: 108px; }
.upload-tip { margin-top: 8px; color: #b6c9de; font-size: 13px; line-height: 1.65; }
@media (max-width: 600px) {
  .publish-form { column-gap: 12px; }
  .publish-form .half-field { grid-column: 1 / -1; }
}
</style>
