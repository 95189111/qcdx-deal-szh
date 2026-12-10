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
  { name: '数码产品', icon: Mouse, accent: '#54adff' },
  { name: '图书教材', icon: Reading, accent: '#ffb261' },
  { name: '交通工具', icon: Bicycle, accent: '#3fdcc6' },
  { name: '生活用品', icon: House, accent: '#b0dc68' },
  { name: '服饰鞋包', icon: ShoppingBag, accent: '#c896ff' },
]

// 轮播接口中的活动标题可能相同，用实物图说明区分每一张。
const bannerNotes = {
  '/images/banner1.webp': { category: '数码产品', alt: '键盘上的白色智能手机', detail: '选购二手数码时，可以先对比价格、配件和使用成色。', turn: true, focus: '22% 50%' },
  '/images/banner2.webp': { category: '服饰鞋包', alt: '按大小陈列的二手手袋和钱包', detail: '浏览同学们的闲置衣物和包袋，留意尺寸、材质和实物细节。', focus: '50% 37%' },
  '/images/banner3.webp': { category: '数码产品', alt: '摆放着各色便携相机的二手摊位', detail: '挑一台日常随身的相机，先看看机身外观和卖家说明。', focus: '50% 59%' },
  '/images/banner4.webp': { category: '数码产品', alt: '黑色相机的取景器和背部按键', detail: '买二手相机，可以提前向卖家了解电池、镜头和机身情况。', focus: '50% 43%' },
  '/images/banner5.webp': { category: '交通工具', alt: '红色车架的山地自行车', detail: '寻找校园通勤单车时，记得查看车况和约定的交易地点。', focus: '50% 70%' },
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
          <router-link class="browse-action glass-link" to="/product-list">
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
              <img
                class="banner-image"
                :class="{ 'turned-photo': bannerNotes[banner.image]?.turn, 'has-zoom': index === activeSlide || index === previousSlide }"
                :style="{ objectPosition: bannerNotes[banner.image]?.focus, animationPlayState: !paused && index === activeSlide ? 'running' : 'paused' }"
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
          >
            <span class="thumb-frame">
              <img
                :class="{ 'turned-photo': bannerNotes[banner.image]?.turn }"
                :style="{ objectPosition: bannerNotes[banner.image]?.focus }"
                :src="publicImage(banner.image)"
                alt=""
              />
            </span>
          </button>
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
          <span class="category-icon" aria-hidden="true"><el-icon><component :is="category.icon" /></el-icon></span>
          <span class="category-name">{{ category.name }}</span>
          <el-icon class="category-arrow" aria-hidden="true"><ArrowRight /></el-icon>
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
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(280px, 1.1fr) 72px;
  min-height: 240px;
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
  font-weight: 600;
  letter-spacing: .08em;
  color: #afe2e9;
  &::before { content: ''; width: 18px; height: 2px; background: #78aef9; }
}
.hero-copy h1 {
  margin: 12px 0; color: #eef8ff;
  font-size: clamp(26px, 3vw, 44px); font-weight: 700; line-height: 1.25;
  letter-spacing: var(--heading-tracking); overflow-wrap: anywhere; text-wrap: balance;
}
@media screen and (forced-colors: none) {
  @supports (background-clip: text) {
    .hero-copy h1 {
      background: linear-gradient(108deg, #fff 15%, #d8f4ff 62%, #99e7df);
      background-clip: text; color: transparent;
    }
  }
}
.browse-action, .view-more { display: inline-flex; align-items: center; }
.feature-description { max-width: 28em; margin: 0 0 20px; color: #c7d6e8; font-size: 15px; line-height: 1.85; text-wrap: pretty; }
.browse-action {
  --glass-start: 20 117 123; --glass-end: 44 73 137; --glass-edge: 139 238 222;
  margin-top: auto; gap: 12px; min-height: 40px; padding: 8px 16px; border-radius: 9px;
  font-size: 14px; font-weight: 650; color: #f5fffd;
}
.browse-action .el-icon { color: #c9fff3; }
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .browse-action .el-icon { transition: transform .18s ease; }
  .browse-action:hover .el-icon { transform: translateX(2px); }
}
.gallery {
  position: relative; align-self: center; min-width: 0;
  aspect-ratio: 8 / 5; margin-block: 12px;
  overflow: hidden; border-radius: 14px; background: #101c2c;
}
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
.gallery :deep(.el-carousel__item), .thumb-frame { container-type: size; }
.banner-image { display: block; width: 100%; height: 100%; object-fit: cover; }
/* 竖拍手机横置后，照片的宽高与横幅的高宽对应，按原比例铺满。 */
@supports (width: 1cqh) {
  .banner-image.turned-photo, .thumb-frame img.turned-photo {
    position: absolute; left: 50%; top: 50%; width: 100cqh; height: 100cqw;
    translate: -50% -50%; rotate: -90deg;
  }
}
.banner-image.has-zoom { animation: photo-approach var(--slide-duration) ease-out both; }
@keyframes photo-approach {
  from { transform: scale(1); }
  to { transform: scale(1.025); }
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
.thumb-frame { position: relative; display: block; width: 100%; height: 100%; overflow: hidden; border-radius: 3px; }
.slide-picker img { display: block; width: 100%; height: 100%; object-fit: cover; }
.slide-picker button[aria-current], .slide-picker button:hover { opacity: 1; border-color: #8fbaef; }
.feature-empty { grid-column: 1 / -1; align-self: center; padding: 30px; }
.feature-empty p { margin: 12px 0; color: #bac9dc; }
.feature-empty a, .view-more { color: #aacbfa; }
.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.home-page h2 { font-size: clamp(21px, 1.8vw, 27px); line-height: 1.4; letter-spacing: var(--heading-tracking); }
.view-more { gap: 5px; font-size: 14px; }
.view-more:hover { text-decoration: underline; }
.category-section { display: flex; align-items: center; gap: 24px; margin: 24px 0 28px; }
.category-section h2 { white-space: nowrap; font-size: 17px; }
.category-grid {
  position: relative; isolation: isolate;
  flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px;
}
.category-grid::before {
  content: ''; position: absolute; z-index: -1; pointer-events: none;
  inset: 24% 2% 12%; border-radius: 40%;
  background: linear-gradient(105deg, #267de1, #b67331 31%, #139e8f 50%, #71973e 72%, #8a46b8);
  filter: blur(14px); opacity: .46;
}
.category-item {
  --rim: color-mix(in srgb, var(--category-accent) 58%, white);
  --tint: color-mix(in srgb, var(--category-accent) 38%, transparent);
  position: relative; isolation: isolate; overflow: hidden;
  display: flex; align-items: center; gap: clamp(8px, 1vw, 13px);
  padding: 14px clamp(10px, 1vw, 16px) 17px; min-height: 80px;
  border: 1px solid var(--tint); border-top-color: var(--rim);
  border-radius: 16px;
  background-color: #162335;
  background: radial-gradient(ellipse at 4% 0%, var(--tint), transparent 68%),
    linear-gradient(158deg, #35455ac4, #172437d9 56%, #182535bd);
  -webkit-backdrop-filter: blur(14px) saturate(145%);
  backdrop-filter: blur(14px) saturate(145%);
  box-shadow: inset 0 1px 1px #ffffff63, inset 1px 0 1px #ffffff2e,
    inset 0 -4px 0 #0914218f, inset 0 -5px 1px var(--tint), 0 5px 9px #05101ccb;
  color: #f4f8ff; font-weight: 650;
  transition: transform .22s ease-out, border-color .22s ease-out;
}
/* 两道弧光模拟厚玻璃远端的折光，落在文字下方。 */
.category-item::before, .category-item::after {
  content: ''; position: absolute; z-index: -1; pointer-events: none;
  right: -30%; bottom: -117%; width: 89%; height: 162%; border-radius: 50%;
  transform: rotate(-29deg); transition: transform .35s ease-out;
}
.category-item::before {
  border-top: 1px solid var(--tint);
  background: linear-gradient(164deg, var(--tint), transparent 40%);
  box-shadow: 0 -3px 10px var(--tint);
}
.category-item::after {
  right: -36%; bottom: -130%; border-top: 2px solid var(--tint);
}
.category-icon {
  flex: none; display: grid; place-items: center;
  width: 43px; height: 43px; border-radius: 13px;
  color: #fff; font-size: 25px;
  border: 1px solid var(--rim);
  background: radial-gradient(ellipse at 10% -15%, #ffffffe0, transparent 59%),
    linear-gradient(145deg, var(--category-accent), color-mix(in srgb, var(--category-accent) 35%, #0d1b30) 65%, var(--category-accent) 135%);
  box-shadow: inset 1px 1px 1px #ffffffe0, inset -1px -3px 2px #05122577,
    0 3px 1px #0c1924, 0 6px 11px #07132088;
}
.category-icon .el-icon { filter: drop-shadow(0 1px 1px #102237a6); }
.category-name { white-space: nowrap; font-weight: 600; line-height: 1.5; letter-spacing: .035em; }
.category-arrow { flex: none; margin-left: auto; color: var(--rim); font-size: 12px; }
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .category-item:hover { transform: translateY(-3px); border-color: var(--rim); }
  .category-item:hover::before, .category-item:hover::after { transform: translate(-6px, -3px) rotate(-33deg); }
  .category-item:active { transform: translateY(1px); }
}
@media (max-width: 1100px) { .category-arrow { display: none; } }
.products-grid, .info-grid { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 18px; }
.state { padding-block: 20px; color: #aabed7; }
.info-section { margin-top: 35px; padding-top: 23px; border-top: 1px solid #324155; }
.info-section h2 { font-size: 18px; margin-bottom: 18px; }
.info-item { display: flex; align-items: center; gap: 12px; }
.info-item > .el-icon { flex: none; color: #9eb5d1; font-size: 22px; }
.info-item h3 { font-size: 14px; font-weight: 650; }
.info-item p { margin: 4px 0 0; color: #b5c4d6; font-size: 13px; line-height: 1.65; }
@media(max-width: 900px) {
  .banner-section { grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr) 57px; }
  .slide-picker { padding: 7px; }
  .category-section { display: block; }
  .category-section h2 { margin-bottom: 12px; }
  .products-grid, .info-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 641px) and (max-width: 750px) {
  .category-item { flex-direction: column; gap: 8px; }
}
@media(max-width: 640px) {
  .home-page { width: calc(100% - 28px); padding-top: 14px; }
  .banner-section { grid-template-columns: 1fr; }
  .hero-copy { padding: 16px; display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: center; }
  .feature-label { grid-column: 1 / -1; font-size: 12px; }
  .hero-copy h1 { font-size: clamp(22px, 5.5vw, 30px); margin: 0; }
  .feature-description { display: none; }
  .browse-action { align-self: center; margin: 0; min-height: 36px; font-size: 12px; gap: 4px; padding: 6px 9px; }
  .gallery { grid-row: 1; margin: 8px 8px 0; border-radius: 10px; }
  .carousel-controls { bottom: 6px; right: 6px; }
  .carousel-controls button { width: 32px; height: 32px; }
  .slide-picker { flex-direction: row; gap: 6px; padding: 7px 12px; border-top: 1px solid #34445e; }
  .slide-picker button { width: 46px; height: 32px; }
  .category-section { margin: 18px 0 21px; }
  .category-grid { gap: 6px; }
  .category-item { justify-content: center; flex-direction: column; gap: 8px; min-height: 79px; padding: 8px 2px 11px; border-radius: 12px; font-size: 12px; }
  .category-icon { width: 33px; height: 33px; border-radius: 10px; font-size: 21px; }
  .category-name { letter-spacing: 0; }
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
