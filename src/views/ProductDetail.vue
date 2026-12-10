<template>
  <div class="product-detail-page">
    <div class="container" v-loading="loading">
      <nav class="breadcrumbs" aria-label="面包屑">
        <router-link to="/product-list">商品集市</router-link><span aria-hidden="true">/</span>商品详情
      </nav>
      <div class="product-detail-card" v-if="product">
        <div class="image-section">
          <div class="inspection-stage" :class="{ magnified }" @pointermove="moveFocus">
            <button type="button" class="image-trigger" aria-label="查看商品大图" aria-haspopup="dialog" @click="openPreview">
              <el-image
                :src="publicImage(product.images[selected])"
                :alt="product.title"
                fit="contain"
                class="main-image"
              />
            </button>
            <SoldStamp v-if="product.status === '已售出'" />
          </div>
          <div class="gallery-tools">
            <span class="image-index" aria-label="商品图片">
              <el-icon><Picture /></el-icon>{{ selected + 1 }} / {{ product.images.length }}
            </span>
            <button type="button" class="zoom-toggle" :aria-pressed="magnified" @click="magnified = !magnified">
              <el-icon><component :is="magnified ? ZoomOut : ZoomIn" /></el-icon>
              {{ magnified ? '缩小图片' : '2× 放大' }}
            </button>
            <button type="button" aria-haspopup="dialog" :aria-expanded="previewOpen" @click="previewOpen ? closePreview() : openPreview($event)">
              <el-icon><component :is="previewOpen ? Close : FullScreen" /></el-icon>
              {{ previewOpen ? '收起大图' : '查看大图' }}
            </button>
          </div>
          <el-image-viewer
            v-if="previewOpen"
            teleported
            :url-list="product.images.map(publicImage)"
            :initial-index="selected"
            :zoom-rate="1.2"
            @switch="selected = $event"
            @close="closePreview"
          >
            <template #progress="{ activeIndex, total }">
              <button type="button" class="preview-return" @click="closePreview">
                <el-icon><Close /></el-icon>收起大图
                <span v-if="total > 1">{{ activeIndex + 1 }} / {{ total }}</span>
              </button>
            </template>
          </el-image-viewer>
          <div v-if="product.images.length > 1" class="thumbs">
            <button v-for="(image, index) in product.images" :key="index" type="button"
              :aria-pressed="selected === index" :aria-label="'查看第' + (index + 1) + '张图片'" @click="selected = index">
              <img :src="publicImage(image)" alt="" />
            </button>
          </div>
        </div>

        <div class="info-section">
          <h1 class="product-title">{{ product.title }}</h1>

          <div class="price-row">
            <span class="current-price"><small>¥</small>{{ product.price }}</span>
            <span class="original-price"
              >原价 ¥{{ product.originalPrice }}</span
            >
            <el-tag v-if="product.originalPrice > product.price" type="success"
              >省 ¥{{ product.originalPrice - product.price }}</el-tag
            >
          </div>

          <div class="info-grid">
            <div class="info-item">
              <span class="label">商品成色：</span>
              <el-tag>{{ product.condition }}</el-tag>
            </div>
            <div class="info-item">
              <span class="label">商品分类：</span>
              <span>{{ product.category }}</span>
            </div>
            <div class="info-item">
              <span class="label">交易地点：</span>
              <span>{{ product.location }}</span>
            </div>
            <div class="info-item">
              <span class="label">发布时间：</span>
              <span>{{ product.publishTime }}</span>
            </div>
          </div>

          <div class="action-buttons">
            <el-button
              type="primary"
              size="large"
              :icon="ShoppingCart"
              :disabled="product.status === '已售出' || collection.inCart(product.id)"
              @click="collection.addToCart(product)"
            >
              {{ product.status === '已售出' ? '已售出' : collection.inCart(product.id) ? '已在购物车' : '加入购物车' }}
            </el-button>
            <el-button
              size="large"
              :icon="isFavorited ? StarFilled : Star"
              :class="{ 'is-favorited': isFavorited }"
              :aria-pressed="isFavorited"
              @click="collection.toggleFavorite(product)"
            >
              {{ isFavorited ? '已收藏' : '收藏' }}
            </el-button>
          </div>

          <el-divider />

          <div class="seller-section">
            <h3>卖家信息</h3>
            <div class="seller-info">
              <el-avatar :size="60" :src="publicImage(product.seller.avatar)" />
              <div class="seller-details">
                <p class="seller-name">{{ product.seller.nickname }}</p>
                <p class="seller-school">{{ product.seller.school }}</p>
              </div>
              <router-link class="contact-seller" :to="{ name: 'product-chat', params: { id: product.id } }">
                <el-icon><ChatSquare /></el-icon>联系卖家
              </router-link>
            </div>
          </div>
        </div>
      </div>

      <div v-if="product" class="description-section">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>商品详情</span>
            </div>
          </template>
          <div class="description-content">
            <p>{{ product?.description }}</p>
          </div>
        </el-card>
      </div>
      <ProductComments v-if="product" :key="product.id" :product="product" />
      <el-empty v-if="!loading && !product" :description="unavailable ? '商品已下架' : '暂无商品详情'">
        <router-link to="/product-list">返回商品集市</router-link>
      </el-empty>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ChatSquare, Close, FullScreen, Picture, ShoppingCart, Star, StarFilled, ZoomIn, ZoomOut } from '@element-plus/icons-vue'
import { publicImage } from '../assets/publicImage'
import { getDetail } from '../api/index'
import { useCollectionStore } from '../stores/collection'
import SoldStamp from '../components/SoldStamp.vue'
import ProductComments from '../components/ProductComments.vue'

const route = useRoute()
// 获取商品详情数据
const product = ref(null)
const loading = ref(true)
const unavailable = ref(false)
const revision = ref(0)
const refreshProduct = () => { revision.value++ }
onMounted(() => window.addEventListener('qcdx:market-change', refreshProduct))
onUnmounted(() => window.removeEventListener('qcdx:market-change', refreshProduct))
const selected = ref(0)
const magnified = ref(false)
const previewOpen = ref(false)
let previewTrigger
const collection = useCollectionStore()
const isFavorited = computed(() => collection.isFavorite(product.value?.id))

function openPreview(event) {
  previewTrigger = event.currentTarget
  previewOpen.value = true
}

async function closePreview() {
  previewOpen.value = false
  await nextTick()
  previewTrigger?.focus({ preventScroll: true })
}

function moveFocus(event) {
  if (!magnified.value || event.pointerType !== 'mouse') return
  const frame = event.currentTarget
  const { left, top, width, height } = frame.getBoundingClientRect()
  frame.style.setProperty('--focus-x', (event.clientX - left) / width * 100 + '%')
  frame.style.setProperty('--focus-y', (event.clientY - top) / height * 100 + '%')
}

watch([() => route.params.id, revision], async ([id], [previousId], onCleanup) => {
  let active = true
  onCleanup(() => {
    active = false
  })
  if (id !== previousId) {
    product.value = null
    selected.value = 0
    magnified.value = false
    previewOpen.value = false
    unavailable.value = false
    loading.value = true
  }
  try {
    const result = await getDetail(id)
    if (active) {
      product.value = result.data
      unavailable.value = !result.data
    }
  } catch {
    // 接口错误由响应拦截器提示
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })

</script>

<style lang="less" scoped>
.product-detail-page { padding: clamp(24px,3.2vw,48px) 0 64px; }
.product-detail-page .container { min-height: 350px; }
.breadcrumbs {
  display: flex; align-items: center; gap: 12px; margin-bottom: 20px;
  font-size: 14px; color: #a7bedc;
  a { color: #83d1ff; text-decoration: none; }
  a:hover { text-decoration: underline; }
}
.product-detail-card {
  display: grid;
  grid-template-columns: minmax(0,1.04fr) minmax(0,1fr);
  align-items: start; gap: clamp(24px,4vw,58px); padding: clamp(16px,3vw,36px);
  border: 1px solid #325077; border-radius: 22px;
  background: #122033;
}
.image-section { min-width: 0; }
.image-trigger {
  display: block; width: 100%; border: 0; padding: 0; background: transparent; cursor: zoom-in;
  &:focus-visible { outline-offset: -3px; }
}
.inspection-stage {
  position: relative;
  border: 1px solid #426794;
  border-radius: 13px 13px 0 0;
  overflow: hidden;
  &.magnified :deep(.el-image__inner) {
    transform: scale(2);
    transform-origin: var(--focus-x, 50%) var(--focus-y, 50%);
    cursor: crosshair;
  }
}
.main-image {
  display: block; width: 100%; aspect-ratio: 1.1; overflow: hidden;
  background-color: #0b141f;
}
.gallery-tools {
  display: flex; align-items: center; flex-wrap: wrap; gap: 6px;
  padding: 8px 10px; border: 1px solid #426794; border-top: 0; border-radius: 0 0 13px 13px;
  background: #18283b;
  .image-index, button { display: inline-flex; align-items: center; gap: 6px; }
  .image-index { color: #a4dfff; font-variant-numeric: tabular-nums; margin-right: auto; }
  button {
    min-height: 32px; padding: 4px 8px; color: #d5eaff; background: #112a48; border: 1px solid #395876;
    border-radius: 5px; font-size: 13px; cursor: pointer;
    &:hover, &[aria-pressed='true'] { background: #19436e; border-color: #61cfff; }
  }
}
.preview-return {
  display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px;
  color: #f1f7ff; background: #132942; border: 1px solid #7498bd; border-radius: 20px;
  cursor: pointer; white-space: nowrap;
  span { padding-left: 8px; border-left: 1px solid #6884a3; font-variant-numeric: tabular-nums; }
}
.thumbs { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
.thumbs button {
  padding: 2px; border: 1px solid #405b80; border-radius: 8px; background: #0c192a; cursor: pointer;
  img { width: 52px; height: 52px; display: block; object-fit: cover; border-radius: 5px; }
  &[aria-pressed='true'] { border-color: #81e2ff; box-shadow: 0 0 0 2px #397fff61; }
}
.info-section { min-width: 0; }
.product-title {
  margin: .15em 0 .45em; color: #f1f7ff; font-size: clamp(26px,3vw,42px);
  letter-spacing: var(--heading-tracking); line-height: 1.35; text-wrap: balance; overflow-wrap: anywhere;
}
.price-row { display: flex; gap: 14px; align-items: baseline; flex-wrap: wrap; }
.current-price {
  color: var(--price-ink); font-family: var(--font-price); font-size: clamp(31px,3.2vw,46px);
  font-weight: 700; line-height: 1.15; font-variant-numeric: tabular-nums; letter-spacing: -.025em; overflow-wrap: anywhere;
}
.current-price small { margin-right: 3px; font-size: .62em; font-weight: 600; }
.original-price { color: #adbed6; font-variant-numeric: tabular-nums; text-decoration: line-through; }
.info-grid {
  display: grid; grid-template-columns: repeat(2,minmax(0,1fr));
  gap: 20px; margin: 24px 0; padding-block: 20px;
  border-block: 1px solid #2c4462;
}
.info-item { display: grid; gap: 6px; justify-items: start; color: #dfecff; line-height: 1.6; overflow-wrap: anywhere; }
.label, .seller-school { font-size: 13px; color: #a7bad4; }
.action-buttons { display: flex; flex-wrap: wrap; gap: 10px; }
.action-buttons .el-button { margin: 0; border-radius: 8px; }
.action-buttons .el-button--primary { min-width: 9.25em; }
@media (prefers-reduced-motion: no-preference) {
  .action-buttons .el-button { transition: background-color 140ms, border-color 140ms, transform 100ms; }
  .action-buttons .el-button:active { transform: translateY(1px); }
}
.is-favorited { border-color: #82d6ff; color: #82d6ff; background: #143150; }
.seller-section h3 { color: var(--ink); font-size: 17px; margin: 0 0 15px; }
.seller-info { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.seller-details { min-width: 0; margin-right: auto; }
.seller-name { color: #eef4ff; font-weight: 650; }
.contact-seller {
  display: inline-flex; align-items: center; gap: 7px; padding: 7px 13px;
  color: #b6dbff; background: #142e4f; border: 1px solid #386399; border-radius: 8px; text-decoration: none;
  &:hover { border-color: #82bfff; background: #1d3b60; }
}
.description-section { margin-top: 22px; }
.description-section .el-card {
  border: 1px solid #2d486d; border-radius: 14px; box-shadow: none; background: #122033;
}
.card-header { color: #e6f6ff; font-family: var(--font-heading); font-size: 19px; font-weight: 700; letter-spacing: var(--heading-tracking); }
.description-content { max-width: 38em; color: #cedcec; font-size: clamp(15px, 1.2vw, 17px); line-height: 1.85; white-space: pre-line; overflow-wrap: anywhere; }
@media (max-width: 760px) {
  .product-detail-card { grid-template-columns: minmax(0,1fr); gap: 16px; }
  .main-image { aspect-ratio: 1.25; }
}
</style>
