<template>
  <div class="product-list-page">
    <div class="container">
      <header class="list-heading">
        <h1>商品集市</h1>
        <span class="result-count" role="status" aria-live="polite">
          <el-icon><Goods /></el-icon>
          <template v-if="loading">正在加载</template>
          <template v-else-if="loadError">加载失败</template>
          <template v-else><b>{{ products.length }}</b> 件商品</template>
        </span>
      </header>
      <div class="filter-section">
        <div class="filter-row">
          <div class="filter-item">
            <span class="filter-label">商品分类</span>
            <el-radio-group
              v-model="selectedCategory"
              aria-label="商品分类"
              @change="handleSearch"
            >
              <el-radio-button
                v-for="category in categories"
                :key="category"
                :value="category"
                :label="category"
              />
            </el-radio-group>
          </div>
        </div>

        <div class="filter-row">
          <div class="search-bar">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索商品名称或描述"
              aria-label="搜索商品名称或描述"
              size="large"
              clearable
              @clear="handleSearch"
              @keyup.enter="handleSearch"
            >
              <template #append>
                <el-button :icon="SearchIcon" @click="handleSearch"
                  >搜索</el-button
                >
              </template>
            </el-input>
          </div>
        </div>
      </div>

      <div v-if="appliedCategory !== '全部' || appliedKeyword" class="active-filters" aria-label="当前筛选">
        <el-icon aria-hidden="true"><Filter /></el-icon>
        <button v-if="appliedCategory !== '全部'" type="button" :aria-label="'移除分类：' + appliedCategory"
          @click="setFilters('全部', appliedKeyword)">
          {{ appliedCategory }} <el-icon><Close /></el-icon>
        </button>
        <button v-if="appliedKeyword" type="button" :aria-label="'移除关键词：' + appliedKeyword"
          @click="setFilters(appliedCategory, '')">
          <span>“{{ appliedKeyword }}”</span><el-icon><Close /></el-icon>
        </button>
      </div>
      <div class="results" :aria-busy="loading">
        <div v-if="loading" class="products-grid skeletons" aria-hidden="true">
          <div v-for="index in 4" :key="index"><i></i><i></i></div>
        </div>
        <el-result v-else-if="loadError" icon="warning" title="商品暂时无法加载">
          <template #extra><el-button @click="retry++">重新加载</el-button></template>
        </el-result>
        <div class="products-grid" v-else-if="products.length">
          <ProductCard
            v-for="product in products"
            :key="product.id"
            :product="product"
          />
        </div>
        <el-empty v-else description="没有找到符合条件的商品">
          <el-button v-if="appliedCategory !== '全部' || appliedKeyword" @click="setFilters('全部', '')">清除筛选</el-button>
        </el-empty>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Close, Filter, Goods, Search as SearchIcon } from '@element-plus/icons-vue'
import ProductCard from '@/components/ProductCard.vue'
import { getList } from '../api/index'
import { productCategories } from '../api/productCategories'

const categories = ['全部', ...productCategories]
const route = useRoute()
const router = useRouter()
const selectedCategory = ref('全部')
const searchKeyword = ref('')
const products = ref([])
const loading = ref(true)
const loadError = ref(false)
const retry = ref(0)
const appliedCategory = computed(() => categories.includes(route.query.category) ? route.query.category : '全部')
const appliedKeyword = computed(() => typeof route.query.keyword === 'string' ? route.query.keyword : '')

function setFilters(category, keyword) {
  const query = { category }
  if (keyword.trim()) query.keyword = keyword.trim()
  if (appliedCategory.value === category && appliedKeyword.value === (query.keyword || '')) {
    retry.value++
  }
  router.replace({ path: '/product-list', query })
}
const handleSearch = () => setFilters(selectedCategory.value, searchKeyword.value)

const refreshCatalog = () => { retry.value++ }
onMounted(() => window.addEventListener('qcdx:market-change', refreshCatalog))
onUnmounted(() => window.removeEventListener('qcdx:market-change', refreshCatalog))

watch([appliedCategory, appliedKeyword], ([category, keyword]) => {
  selectedCategory.value = category
  searchKeyword.value = keyword
}, { immediate: true })

watch([appliedCategory, appliedKeyword, retry], async ([category, keyword], _, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  loading.value = true
  loadError.value = false
  try {
    const result = await getList(keyword ? { category, keyword } : { category })
    if (active) products.value = result.data
  } catch {
    if (active) loadError.value = true
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })
</script>

<style lang="less" scoped>
.product-list-page { padding: clamp(28px, 4vw, 56px) 0 64px; }
.list-heading {
  display: flex; justify-content: space-between; align-items: baseline; gap: 16px;
  margin-bottom: 24px;
  h1 { color: #f2f7ff; font-size: clamp(28px, 3.2vw, 44px); letter-spacing: var(--heading-tracking); line-height: 1.28; }
  span { color: #99cfff; font-weight: 600; font-variant-numeric: tabular-nums; }
}
.filter-section {
  position: relative;
  display: flex; align-items: end; flex-wrap: wrap; justify-content: space-between;
  gap: 20px 28px; padding: clamp(18px, 2.6vw, 30px); margin-bottom: 30px;
  border: 1px solid #304d72; border-radius: 12px;
  background: #132236;
  .filter-row { min-width: 0; }
  .filter-row:last-child { flex: 1 1 235px; max-width: 380px; }
  .filter-label { display: block; margin-bottom: 12px; color: #cbdef7; font-weight: 600; letter-spacing: .05em; }
  :deep(.el-radio-group) { gap: 7px; }
  :deep(.el-radio-button__inner) {
    padding: 10px 14px; border: 1px solid #3a5476; border-radius: 7px;
    box-shadow: none; background: #0a1b33; color: #bdd2ec;
  }
  :deep(.el-radio-button__inner:hover) { border-color: #65b9fe; color: #d6efff; }
  :deep(.el-radio-button.is-active .el-radio-button__inner) {
    background: #254b7b; color: #fff; border-color: #648fc5;
  }
  :deep(.el-input__wrapper) { border-radius: 8px 0 0 8px; background: #07152a; }
  :deep(.el-input-group__append) { border-radius: 0 8px 8px 0; color: #d6eaff; background: #17345c; }
}
.results { min-height: 220px; }
.result-count {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 7px 11px;
  color: #b2c4d9;
  b { color: #eafcff; font-family: var(--font-price); font-size: 1.15em; }
}
.active-filters {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: -12px 0 20px; color: #82c8ff;
  button {
    display: inline-flex; align-items: center; gap: 6px; max-width: 100%;
    border: 1px solid #335b85; border-radius: 5px; padding: 5px 9px;
    color: #c0e7ff; background: #112740; cursor: pointer;
    &:hover { border-color: #77d8ff; }
    span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  }
}
.skeletons > div {
  padding: 0 14px 16px; border-radius: 14px; border: 1px solid var(--line); background: #111f35;
  &::before { content: ''; display: block; aspect-ratio: 1.6; margin-inline: -14px; border-radius: 14px 14px 0 0; background: linear-gradient(105deg,#14253c 20%,#244568 48%,#14253c 75%); background-size: 220% 100%; }
  i { display: block; width: 72%; height: 11px; margin-top: 14px; background: #253852; border-radius: 2px; }
  i:last-child { width: 36%; }
}
@media (prefers-reduced-motion: no-preference) {
  .skeletons > div::before { animation: result-loading 1.2s ease-out 1; }
  @keyframes result-loading { from { background-position: 100% 0; } to { background-position: -100% 0; } }
}
.products-grid { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: clamp(14px,2vw,24px); }
@media (max-width: 980px) { .products-grid { grid-template-columns: repeat(3,minmax(0,1fr)); } }
@media (max-width: 740px) {
  .products-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .filter-section .filter-row:last-child { max-width: 100%; }
}
@media (max-width: 350px) { .products-grid { grid-template-columns: minmax(0,1fr); } }
</style>
