<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  ArrowLeft, ArrowRight, Bicycle, ChatDotRound, Goods, House, Lock, Mouse,
  Reading, Right, ShoppingBag, User, VideoPause, VideoPlay,
} from '@element-plus/icons-vue'
import ProductCard from '@/components/ProductCard.vue'
import { getBanners, getLatestProducts } from '../api/index'
import { publicImage } from '../assets/publicImage'

const banners = ref([])
const latestProducts = ref([])
const loading = ref(true)
const loadingProducts = ref(true)
const bannerError = ref(false)
const productsError = ref(false)
const carousel = ref(null)
const activeSlide = ref(0)
const previousSlide = ref(-1)
const slideDuration = 7000
const featured = computed(() => banners.value[activeSlide.value] || banners.value[0])
const paused = ref(true)
let motionPreference

const categories = [
  { name: '数码产品', icon: Mouse, accent: '#8bc5ff' },
  { name: '图书教材', icon: Reading, accent: '#f2cc88' },
  { name: '交通工具', icon: Bicycle, accent: '#85dccd' },
  { name: '生活用品', icon: House, accent: '#b9d995' },
  { name: '服饰鞋包', icon: ShoppingBag, accent: '#d4acf5' },
]

// 轮播接口中的活动标题可能相同，用实物图说明区分每一张。
const bannerNotes = {
  '/images/banner1.webp': { category: '数码产品', alt: '键盘上的白色智能手机', detail: '选购二手数码时，可以先对比价格、配件和使用成色。' },
  '/images/banner2.webp': { category: '服饰鞋包', alt: '按大小陈列的二手手袋和钱包', detail: '浏览同学们的闲置衣物和包袋，留意尺寸、材质和实物细节。' },
  '/images/banner3.webp': { category: '数码产品', alt: '摆放着各色便携相机的二手摊位', detail: '挑一台日常随身的相机，先看看机身外观和卖家说明。' },
  '/images/banner4.webp': { category: '数码产品', alt: '黑色相机的取景器和背部按键', detail: '买二手相机，可以提前向卖家了解电池、镜头和机身情况。' },
  '/images/banner5.webp': { category: '交通工具', alt: '红色车架的山地自行车', detail: '寻找校园通勤单车时，记得查看车况和约定的交易地点。' },
}
const featureNote = computed(() => bannerNotes[featured.value?.image])

const benefits = [
  { name: '安全交易', detail: '平台保障交易安全', icon: Lock },
  { name: '实名认证', detail: '校园用户真实可信', icon: User },
  { name: '便捷沟通', detail: '实时在线聊天', icon: ChatDotRound },
  { name: '品类丰富', detail: '各类商品应有尽有', icon: Goods },
]

async function loadFeatured() {
  loading.value = true
  bannerError.value = false
  try {
    const result = await getBanners()
    banners.value = result.data.filter(item => item.title && item.image)
    activeSlide.value = 0
  } catch {
    bannerError.value = true
  } finally {
    loading.value = false
  }
}

let latestRequest = 0
async function loadLatest() {
  const request = ++latestRequest
  loadingProducts.value = latestProducts.value.length === 0
  productsError.value = false
  try {
    const result = await getLatestProducts()
    if (request === latestRequest) latestProducts.value = result.data
  } catch {
    if (request === latestRequest) productsError.value = true
  } finally {
    if (request === latestRequest) loadingProducts.value = false
  }
}

function handleSlideChange(index, previous) {
  previousSlide.value = previous
  activeSlide.value = index
}

function syncMotionPreference() {
  paused.value = motionPreference.matches
}

function pauseForKeyboard(event) {
  if (event.target.matches(':focus-visible')) paused.value = true
}

onMounted(() => {
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
  syncMotionPreference()
  motionPreference.addEventListener('change', syncMotionPreference)
  window.addEventListener('qcdx:market-change', loadLatest)
  loadFeatured()
  loadLatest()
})
onBeforeUnmount(() => {
  motionPreference?.removeEventListener('change', syncMotionPreference)
  window.removeEventListener('qcdx:market-change', loadLatest)
})
</script>

<template>
  <div class="home-page">
    <section class="banner-section" aria-label="集市推荐" @focusin="pauseForKeyboard">
      <template v-if="featured">
        <div class="hero-copy">
          <p class="feature-label">{{ featureNote?.category || '集市推荐' }}</p>
          <h1>{{ featured.title }}</h1>
          <p v-if="featureNote" class="feature-description">{{ featureNote.detail }}</p>
          <router-link class="browse-action" to="/product-list">
            浏览全部商品 <el-icon><Right /></el-icon>
          </router-link>
        </div>
        <div class="gallery" :style="{ '--slide-duration': slideDuration + 'ms' }">
          <el-carousel
            ref="carousel"
            :autoplay="!paused"
            :interval="slideDuration"
            :pause-on-hover="false"
            arrow="never"
            indicator-position="none"
            height="100%"
            @change="handleSlideChange"
          >
            <el-carousel-item v-for="(banner, index) in banners" :key="banner.id" :aria-hidden="index !== activeSlide">
              <img class="gallery-backdrop" :src="publicImage(banner.image)" alt="" aria-hidden="true" />
              <img
                class="banner-image"
                :class="{ 'has-zoom': index === activeSlide || index === previousSlide }"
                :style="{ animationPlayState: !paused && index === activeSlide ? 'running' : 'paused' }"
                :src="publicImage(banner.image)"
                :alt="bannerNotes[banner.image]?.alt || banner.title"
              />
            </el-carousel-item>
          </el-carousel>
          <div v-if="banners.length > 1" class="carousel-controls">
            <button type="button" aria-label="上一张" @click="carousel.prev()"><el-icon><ArrowLeft /></el-icon></button>
            <span class="slide-count">{{ activeSlide + 1 }} / {{ banners.length }}</span>
            <button type="button" aria-label="下一张" @click="carousel.next()"><el-icon><ArrowRight /></el-icon></button>
            <button type="button" class="pause-button" :aria-label="paused ? '播放轮播' : '暂停轮播'" @click="paused = !paused">
              <el-icon><component :is="paused ? VideoPlay : VideoPause" /></el-icon>
            </button>
          </div>
        </div>
        <div v-if="banners.length > 1" class="slide-picker" aria-label="选择轮播图片">
          <button
            v-for="(banner, index) in banners"
            :key="banner.id"
            type="button"
            :aria-label="'查看第' + (index + 1) + '张，' + (bannerNotes[banner.image]?.alt || banner.title)"
            :aria-current="activeSlide === index ? 'true' : undefined"
            @click="carousel.setActiveItem(index)"
          ><img :src="publicImage(banner.image)" alt="" /></button>
        </div>
      </template>
      <div v-else class="feature-empty" :aria-busy="loading">
        <h1>集市推荐</h1>
        <p>{{ loading ? '正在加载推荐商品…' : bannerError ? '推荐商品暂时无法加载' : '暂无推荐商品' }}</p>
        <el-button v-if="bannerError" @click="loadFeatured">重新加载</el-button>
        <router-link v-else-if="!loading" to="/product-list">浏览全部商品</router-link>
      </div>
    </section>

    <section class="category-section" aria-labelledby="category-heading">
      <h2 id="category-heading">商品分类</h2>
      <div class="category-grid">
        <router-link
          v-for="category in categories"
          :key="category.name"
          class="category-item"
          :style="{ '--category-accent': category.accent }"
          :to="{ path: '/product-list', query: { category: category.name } }"
        >
          <span class="category-icon"><el-icon><component :is="category.icon" /></el-icon></span>
          <span>{{ category.name }}</span><el-icon class="category-arrow"><ArrowRight /></el-icon>
        </router-link>
      </div>
    </section>

    <section class="products-section" aria-labelledby="products-heading">
      <div class="section-header">
        <h2 id="products-heading">最新商品</h2>
        <router-link class="view-more" to="/product-list">查看更多 <el-icon><Right /></el-icon></router-link>
      </div>
      <div v-if="latestProducts.length" class="products-grid">
        <ProductCard v-for="product in latestProducts" :key="product.id" :product="product" />
      </div>
      <p v-else-if="loadingProducts" class="state" aria-busy="true">正在加载最新商品…</p>
      <div v-else-if="productsError" class="state">商品暂时无法加载 <el-button @click="loadLatest">重试</el-button></div>
      <el-empty v-else description="暂无商品" />
    </section>

    <section class="info-section" aria-labelledby="info-heading">
      <h2 id="info-heading">为什么选择我们</h2>
      <div class="info-grid">
        <div v-for="benefit in benefits" :key="benefit.name" class="info-item">
          <el-icon><component :is="benefit.icon" /></el-icon>
          <div><h3>{{ benefit.name }}</h3><p>{{ benefit.detail }}</p></div>
        </div>
      </div>
    </section>
  </div>
</template>

<style lang="less" scoped>
.home-page {
  width: min(calc(100% - 48px), 1240px);
  margin-inline: auto;
  padding: 22px 0 52px;
  color: #eef3fb;
}
.home-page a { text-decoration: none; }
.home-page :focus-visible { outline: 3px solid #9cc6ff; outline-offset: 3px; }
.banner-section {
  --gallery-height: clamp(282px, 23vw, 312px);
  display: grid;
  grid-template-columns: minmax(280px, .88fr) minmax(280px, 1.12fr) 72px;
  min-height: var(--gallery-height);
  overflow: hidden;
  border: 1px solid #34445e;
  border-radius: 14px;
  background: linear-gradient(120deg, #213e62 0%, #16283e 48%, #101c2c 80%);
}
.hero-copy {
  min-width: 0;
  display: flex;
  align-items: flex-start;
  flex-direction: column;
  padding: clamp(22px, 2.6vw, 38px);
}
.feature-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 13px;
  font-weight: 650;
  color: #b0c9ed;
  &::before { content: ''; width: 18px; height: 2px; background: #78aef9; }
}
.hero-copy h1 { font-size: clamp(24px, 3vw, 42px); line-height: 1.15; letter-spacing: -.04em; margin: 13px 0 12px; word-break: keep-all; overflow-wrap: anywhere; text-wrap: pretty; }
.browse-action, .view-more { display: inline-flex; align-items: center; }
.feature-description { margin: 0 0 20px; color: #c1ccdb; font-size: 15px; line-height: 1.7; max-width: 27em; }
.browse-action { margin-top: auto; gap: 12px; min-height: 40px; padding: 8px 16px; border-radius: 7px; font-size: 14px; font-weight: 650; color: #fff; background: #2e65ba; }
.browse-action:hover { background: #3976ce; }
.gallery { min-width: 0; min-height: var(--gallery-height); position: relative; border-inline: 1px solid #34445e; background: #101c2c; }
.gallery :deep(.el-carousel) { position: absolute; inset: 0; }
/* Element Plus 管理计时和选中项，叠放图片实现交叉淡化。 */
.gallery :deep(.el-carousel__item) {
  transform: none !important;
  opacity: 0;
  pointer-events: none;
  background: #101c2c;
  transition: opacity 1.25s ease-in-out;
}
.gallery :deep(.el-carousel__item.is-active) { opacity: 1; z-index: 1; }
.gallery-backdrop { position: absolute; inset: -8%; width: 116%; height: 116%; object-fit: cover; filter: blur(22px); opacity: .33; }
.banner-image { position: relative; display: block; width: 100%; height: 100%; object-fit: contain; }
.banner-image.has-zoom { animation: photo-approach var(--slide-duration) ease-out both; }
@keyframes photo-approach {
  from { transform: scale(1); }
  to { transform: scale(1.055); }
}
.carousel-controls {
  position: absolute;
  bottom: 10px;
  right: 10px;
  display: flex;
  align-items: center;
  z-index: 3;
  color: #fff;
  background: rgba(13, 22, 37, .88);
  border: 1px solid #8698aa66;
  border-radius: 7px;
}
.carousel-controls button { display: grid; place-items: center; color: inherit; border: 0; background: none; width: 30px; height: 30px; cursor: pointer; }
.carousel-controls .pause-button { border-left: 1px solid #8da4b644; }
.slide-count { padding-inline: 3px; font-size: 11px; font-variant-numeric: tabular-nums; }
.slide-picker { display: flex; flex-direction: column; justify-content: center; gap: 6px; padding: 10px; background: #132034; }
.slide-picker button {
  border: 2px solid transparent;
  padding: 2px;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  width: 100%;
  aspect-ratio: 1.18;
  overflow: hidden;
  opacity: .75;
}
.slide-picker img { width: 100%; height: 100%; object-fit: cover; border-radius: 2px; }
.slide-picker button[aria-current], .slide-picker button:hover { opacity: 1; border-color: #8fbaef; }
.feature-empty { grid-column: 1 / -1; align-self: center; padding: 30px; }
.feature-empty p { margin: 12px 0; color: #bac9dc; }
.feature-empty a, .view-more { color: #aacbfa; }
.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.home-page h2 { font-size: clamp(21px, 1.8vw, 27px); letter-spacing: -.035em; }
.view-more { gap: 5px; font-size: 14px; }
.view-more:hover { text-decoration: underline; }
.category-section { display: flex; align-items: center; gap: 24px; margin: 24px 0 28px; }
.category-section h2 { white-space: nowrap; font-size: 17px; }
.category-grid { flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 9px; }
.category-item {
  display: flex; align-items: center; gap: 9px;
  padding: 11px 13px;
  min-height: 49px;
  border: 1px solid #536e8e;
  border-radius: 9px;
  background: linear-gradient(145deg, #476b90a3, #28415bcc 46%, #1b2f46db 75%);
  box-shadow: inset 0 1px 0 #d3e7ff5c, inset 0 -2px 0 #0e213885, 0 3px 8px #08132466;
  color: #e4eefb;
  font-weight: 650;
  backdrop-filter: blur(8px);
  transition: border-color .2s, transform .2s, background-color .2s;
}
.category-item:hover { transform: translateY(-2px); background-color: #3e6994; border-color: var(--category-accent); }
.category-icon { display: grid; place-items: center; color: var(--category-accent); font-size: 20px; }
.category-arrow { margin-left: auto; color: #8499b7; font-size: 12px; }
.products-grid, .info-grid { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 18px; }
.state { padding-block: 20px; color: #aabed7; }
.info-section { margin-top: 35px; padding-top: 23px; border-top: 1px solid #324155; }
.info-section h2 { font-size: 18px; margin-bottom: 18px; }
.info-item { display: flex; align-items: center; gap: 12px; }
.info-item > .el-icon { flex: none; color: #9eb5d1; font-size: 22px; }
.info-item h3 { font-size: 14px; font-weight: 650; }
.info-item p { margin: 4px 0 0; color: #a7b7ca; font-size: 12px; }
@media(max-width: 900px) {
  .banner-section { grid-template-columns: minmax(0, 1fr) minmax(0, .95fr) 57px; }
  .slide-picker { padding: 7px; }
  .category-section { display: block; }
  .category-section h2 { margin-bottom: 12px; }
  .category-arrow { display: none; }
  .products-grid, .info-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media(max-width: 640px) {
  .home-page { width: calc(100% - 28px); padding-top: 14px; }
  .banner-section { grid-template-columns: 1fr; --gallery-height: clamp(170px, 47vw, 230px); }
  .hero-copy { padding: 16px; display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: center; }
  .feature-label { grid-column: 1 / -1; font-size: 12px; }
  .hero-copy h1 { font-size: clamp(22px, 5.5vw, 30px); margin: 0; }
  .feature-description { display: none; }
  .browse-action { align-self: center; margin: 0; min-height: 36px; font-size: 12px; gap: 4px; padding: 6px 9px; }
  .gallery { grid-row: 1; border: 0; border-bottom: 1px solid #34445e; }
  .carousel-controls { bottom: 6px; right: 6px; }
  .carousel-controls button { width: 32px; height: 32px; }
  .slide-picker { flex-direction: row; gap: 6px; padding: 7px 12px; border-top: 1px solid #34445e; }
  .slide-picker button { width: 46px; height: 32px; }
  .category-section { margin: 18px 0 21px; }
  .category-grid { gap: 4px; }
  .category-item { justify-content: center; flex-direction: column; gap: 6px; min-height: 61px; padding: 6px 2px; font-size: 12px; }
  .category-icon { font-size: 20px; }
  .products-grid { gap: 10px; }
  .section-header { margin-bottom: 12px; }
  .info-grid { gap: 18px 10px; }
  .info-item { gap: 7px; }
}
@media(prefers-reduced-motion: reduce) {
  .category-item, .gallery :deep(.el-carousel__item) { transition: none; }
  .category-item:hover { transform: none; }
  .banner-image.has-zoom { animation: none; }
}
</style>
