<script setup>
import { computed } from 'vue'
import { Check, Location, ShoppingCart, Star, StarFilled, View } from '@element-plus/icons-vue'
import { publicImage } from '../assets/publicImage'
import { useCollectionStore } from '../stores/collection'
import SoldStamp from './SoldStamp.vue'

const props = defineProps({
  product: { type: Object, required: true },
})

const collection = useCollectionStore()
const isFavorited = computed(() => collection.isFavorite(props.product.id))
const added = computed(() => collection.inCart(props.product.id))
const sold = computed(() => props.product.status === '已售出')
const cartLabel = computed(() => sold.value ? '已售出' : added.value ? '已在购物车' : '加入购物车')
</script>

<template>
  <article class="product-card">
    <div class="image-wrapper">
      <img :src="publicImage(product.image)" :alt="product.title" :class="{ sold }" loading="lazy" />
      <SoldStamp v-if="sold" />
      <span v-else class="condition-tag">{{ product.condition }}</span>
    </div>
    <div class="card-content">
      <h3 class="title"><router-link :to="'/product/' + product.id">{{ product.title }}</router-link></h3>
      <div class="price-info">
        <span class="current-price"><small>¥</small>{{ Number(product.price).toLocaleString('zh-CN') }}</span>
        <del v-if="product.originalPrice != null" class="original-price" aria-label="原价">¥{{ Number(product.originalPrice).toLocaleString('zh-CN') }}</del>
      </div>
      <div class="meta-info">
        <span class="location"><el-icon><Location /></el-icon>{{ product.location }}</span>
        <span class="views" :aria-label="'浏览 ' + product.viewCount + ' 次'"><el-icon><View /></el-icon>{{ product.viewCount }}</span>
      </div>
      <div class="seller-row">
        <span class="seller-info">
          <el-avatar :size="22" :src="publicImage(product.seller?.avatar)" />
          <span class="seller-name">{{ product.seller?.nickname }}</span>
        </span>
        <button
          type="button"
          class="icon-button cart-button"
          :class="{ 'just-added': added }"
          :aria-label="cartLabel"
          :title="cartLabel"
          :disabled="sold || added"
          @click="collection.addToCart(product)"
        >
          <el-icon><component :is="added ? Check : ShoppingCart" /></el-icon>
        </button>
      </div>
    </div>
    <button
      type="button"
      class="icon-button favorite-button"
      aria-label="收藏商品"
      :aria-pressed="isFavorited"
      :title="isFavorited ? '取消收藏' : '收藏商品'"
      @click="collection.toggleFavorite(product)"
    ><el-icon><component :is="isFavorited ? StarFilled : Star" /></el-icon></button>
  </article>
</template>

<style scoped>
.product-card {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  color: #e8effa;
  background: #121e31;
  border: 1px solid #2b3b52;
  border-radius: 13px;
  transition: border-color .16s;
}
.image-wrapper { position: relative; aspect-ratio: 1.5; overflow: hidden; background: #1a2535; }
.image-wrapper img { width: 100%; height: 100%; display: block; object-fit: cover; }
.image-wrapper img.sold { filter: grayscale(.75); }
.condition-tag {
  position: absolute;
  bottom: 9px;
  left: 10px;
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.55;
  color: #172636;
  background: #fffffff2;
}
.card-content { flex: 1; display: flex; flex-direction: column; min-width: 0; padding: 14px 15px 9px; }
.title {
  margin: 0; color: #f0f6ff;
  font-size: 16px; line-height: 1.55; font-weight: 600; letter-spacing: .015em;
}
.title a {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  overflow-wrap: anywhere;
  color: inherit;
  text-decoration: none;
}
.title a::after { content: ''; position: absolute; z-index: 1; inset: 0; border-radius: 13px; }
.title a:focus-visible { outline: none; }
.title a:focus-visible::after { outline: 3px solid #9bbfff; outline-offset: -3px; }
.price-info { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; margin-top: 7px; }
.current-price {
  color: var(--price-ink); font-family: var(--font-price); font-size: 25px; font-weight: 700;
  line-height: 1.2; letter-spacing: -.025em; font-variant-numeric: tabular-nums; overflow-wrap: anywhere;
}
.current-price small { margin-right: 3px; font-size: .65em; font-weight: 600; }
.original-price { color: #a6b5c9; font-family: var(--font-price); font-size: 12px; font-variant-numeric: tabular-nums; }
.meta-info, .seller-row, .seller-info, .location, .views { display: flex; align-items: center; }
.meta-info, .seller-row { justify-content: space-between; gap: 7px; }
.meta-info { margin: 12px 0; color: #b3c1d3; font-size: 12px; }
.location, .views { gap: 4px; }
.views { flex-shrink: 0; font-variant-numeric: tabular-nums; }
.seller-row { margin-top: auto; min-height: 40px; padding-top: 5px; border-top: 1px solid #2a384d; }
.seller-info { min-width: 0; gap: 7px; font-size: 12px; color: #cad4e1; }
.seller-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.el-avatar { flex-shrink: 0; }
.icon-button {
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  padding: 0;
  color: inherit;
  border: 0;
  font-size: 18px;
  cursor: pointer;
  transition: background-color .15s, color .15s;
}
.icon-button:focus-visible { outline: 2px solid #90baff; outline-offset: 2px; }
.favorite-button { position: absolute; top: 9px; right: 9px; width: 34px; height: 34px; border-radius: 50%; background: #081323cd; color: #f4f7ff; }
.favorite-button[aria-pressed='true'] { background: #e8f0ff; color: #2058ba; }
.cart-button { position: relative; min-width: 35px; min-height: 32px; padding: 0 7px; gap: 4px; color: #c6dbff; background: #20324c; border-radius: 7px; }
.cart-button.just-added { background: #264977; color: #f5f9ff; }
.cart-button:disabled { cursor: default; }
.cart-button:disabled:not(.just-added) { opacity: .45; }
@media (hover: hover) {
  .product-card:hover { border-color: #506781; }
  .favorite-button:hover { background: #233a59; color: white; }
  .favorite-button[aria-pressed='true']:hover { background: #ccddfb; color: #164ba7; }
  .cart-button:hover { background: #304a6d; }
}
@media (prefers-reduced-motion: no-preference) {
  .cart-button.just-added .el-icon, .favorite-button[aria-pressed='true'] .el-icon { animation: acknowledge .16s ease-out; }
  @keyframes acknowledge { from { transform: scale(.86); } to { transform: scale(1); } }
}
@media (max-width: 560px) {
  .product-card { border-radius: 10px; }
  .image-wrapper { aspect-ratio: 1.16; }
  .card-content { padding: 10px 10px 6px; }
  .title { font-size: 15px; }
  .current-price { font-size: 21px; }
  .condition-tag { bottom: 7px; left: 7px; font-size: 11px; }
  .favorite-button { top: 6px; right: 6px; }
  .meta-info { margin: 9px 0; }
}
</style>
