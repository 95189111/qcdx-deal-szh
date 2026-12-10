<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowDown, Plus, Search, ShoppingCart, Star, Switch } from '@element-plus/icons-vue'
import { publicImage } from '../assets/publicImage'
import { useUserStore } from '../stores/user'
import { useCollectionStore } from '../stores/collection'

const user = useUserStore()
const collection = useCollectionStore()
const route = useRoute()
const router = useRouter()
const keyword = ref('')
watch(
  () => route.query.keyword,
  (value) => { keyword.value = typeof value === 'string' ? value : '' },
  { immediate: true },
)
const search = () => {
  router.push({ path: '/product-list', query: { keyword: keyword.value.trim() || undefined } })
}
const onCommand = (command) => {
  if (command === 'profile') router.push({ name: 'user' })
  if (command === 'logout') user.setUserInfo(null)
}
watch(() => user.userInfo, info => {
  if (!info && route.meta.requiresAuth) {
    router.replace({ name: 'login', query: { redirect: route.fullPath } })
  }
})
</script>

<template>
  <header class="header topbar">
    <div class="topbar-inner">
      <router-link to="/" class="brand" aria-label="汽车大学二手交易平台，返回首页">
        <span class="brand-icon" aria-hidden="true">
          <span class="brand-bag"><el-icon><Switch /></el-icon></span>
        </span>
        <span class="brand-name"><strong>汽车大学</strong><small>二手交易平台</small></span>
      </router-link>
      <nav class="nav" aria-label="主导航">
        <router-link to="/">首页</router-link>
        <router-link to="/product-list">逛集市</router-link>
        <router-link to="/cart" class="collection-link" :aria-label="collection.cartCount ? '购物车，' + collection.cartCount + ' 件商品' : '购物车'" title="购物车">
          <el-icon><ShoppingCart /></el-icon><span>购物车</span>
          <b v-if="collection.cartCount" class="cart-count" aria-hidden="true">{{ collection.cartCount > 99 ? '99+' : collection.cartCount }}</b>
        </router-link>
        <router-link to="/favorites" class="collection-link" aria-label="收藏" title="收藏">
          <el-icon><Star /></el-icon><span>收藏</span>
        </router-link>
      </nav>
      <form class="search" role="search" @submit.prevent="search">
        <button aria-label="搜索商品"><el-icon><Search /></el-icon></button>
        <input v-model="keyword" type="search" aria-label="商品关键词" placeholder="搜索商品" />
      </form>
      <router-link class="publish glass-link" to="/publish"><el-icon><Plus /></el-icon>发布商品</router-link>
      <div v-if="!user.isLoggedIn()" class="auth-links">
        <router-link to="/login">登录</router-link>
        <span aria-hidden="true">/</span>
        <router-link to="/register">注册</router-link>
      </div>
      <el-dropdown v-else trigger="hover" @command="onCommand">
        <button class="profile" type="button">
          <el-avatar :size="30" :src="publicImage(user.userInfo?.avatar)" />
          <span class="username" :title="user.userInfo.nickname || user.userInfo.username">{{ user.userInfo.nickname || user.userInfo.username }}</span>
          <el-icon><ArrowDown /></el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">个人中心</el-dropdown-item>
            <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  font-family: var(--font-ui);
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(17, 27, 44, .97);
  border-bottom: 1px solid rgba(145, 170, 205, .22);
  backdrop-filter: blur(18px) saturate(120%);
}
.topbar-inner {
  width: min(100% - 48px, 1240px);
  min-height: 68px;
  margin-inline: auto;
  display: flex;
  align-items: center;
  gap: clamp(12px, 1.6vw, 26px);
}
a { color: inherit; text-decoration: none; }
.brand, .nav, .auth-links, .publish, .profile, .search { display: flex; align-items: center; }
.brand { flex: none; gap: 10px; min-height: 44px; border-radius: 9px; color: #f2f8ff; white-space: nowrap; }
.brand-name { display: grid; gap: 3px; font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif; }
.brand strong { font-size: 21px; line-height: 1.12; font-weight: 700; letter-spacing: .045em; }
.brand small { color: #b0d9e8; font-size: 11.5px; line-height: 1.2; text-align-last: justify; }
.brand-icon {
  display: grid;
  place-items: center;
  width: 41px; height: 41px; flex: none;
  border: 1px solid #82cbe2; border-bottom-color: #407eac;
  border-radius: 14px 14px 14px 6px;
  background: radial-gradient(ellipse at 8% 0%, #76f1db9c, transparent 57%),
    linear-gradient(145deg, #167e96 0%, #2267ad 52%, #2a3b73 100%);
  box-shadow: inset 0 1px 0 #e6ffff6b, inset 0 -3px 1px #0c2e5d70, 0 2px 6px #050e2059;
}
.brand-bag {
  position: relative; display: grid; place-items: center;
  width: 53%; height: 44%; margin-top: 5px; border-radius: 3px 3px 5px 5px;
  color: #164c71; background: linear-gradient(135deg, #fff 10%, #bfefed 100%);
  box-shadow: 0 2px 2px #10365866;
}
.brand-bag::before {
  content: ''; position: absolute; bottom: 100%;
  width: 48%; height: 34%; box-sizing: border-box;
  border: 2px solid #e6fffb; border-bottom: 0; border-radius: 8px 8px 0 0;
}
.brand-bag .el-icon { font-size: 15px; }
@media (hover: hover) {
  .brand:hover .brand-icon { border-color: #b7f4eb; }
  .brand:hover small { color: #d2f4fb; }
}
.nav { gap: 20px; margin-left: 15px; }
.nav a, .auth-links a { font-weight: 500; line-height: 1.5; letter-spacing: .035em; padding-block: 9px; color: #bfd0e5; white-space: nowrap; }
.nav a.router-link-exact-active, .nav a:hover, .auth-links a:hover { color: #f2f6ff; }
.nav a.router-link-exact-active { box-shadow: inset 0 -2px #7eaaff; }
.collection-link { border: 0; padding-inline: 0; background: none; font: inherit; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; min-width: 24px; font-size: 18px; }
.collection-link span { margin-left: 4px; font-size: 14px; }
.cart-count { min-width: 16px; margin-left: 3px; padding: 1px 4px; border-radius: 8px; background: #3169aa; color: white; font: 600 11px/14px var(--el-font-family); text-align: center; }
.search { color: #e3eeff; gap: 6px; margin-left: auto; padding: 0 12px; background: #101f37; border: 1px solid #2c466a; border-radius: 99px; }
.search input::placeholder { color: #94a8c9; }
.search:focus-within { outline: 2px solid #60c9ff; outline-offset: 1px; }
.search button, .profile { background: none; color: inherit; border: 0; cursor: pointer; }
.search button { padding: 6px 0; display: flex; font-size: 17px; }
.search input { width: clamp(120px, 16vw, 210px); height: 36px; border: 0; background: transparent; outline: none; font: inherit; color: inherit; }
.publish {
  --glass-start: 99 66 147; --glass-end: 143 66 106; --glass-edge: 255 194 218;
  gap: 5px; white-space: nowrap; padding: 9px 15px; border-radius: 99px; color: #fff6fc; font-weight: 500; letter-spacing: .035em;
}
.publish .el-icon { color: #ffdae4; }
.auth-links { gap: 7px; }
.auth-links span { color: #697e9f; }
.profile {
  gap: 8px;
  min-height: 38px;
  padding: 3px 4px;
  color: #eaf3ff;
  font: 500 14px/1.6 var(--font-ui);
}
.profile .el-avatar, .profile .el-icon { flex-shrink: 0; }
.profile .el-icon { color: #aabedc; font-size: 12px; }
.username { max-width: 8em; letter-spacing: .035em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
@media (max-width: 960px) { .collection-link span { display: none; } }
@media (max-width: 900px) {
  .topbar-inner { width: calc(100% - 32px); flex-wrap: wrap; gap: 8px 12px; padding-block: 9px; }
  .nav { order: 4; margin-left: 0; gap: 14px; }
  .search { order: 5; flex: 1; min-width: 60px; }
  .search input { width: 100%; min-width: 0; height: 31px; }
  .brand { margin-right: auto; }
  .topbar-inner::after { content: ''; width: 100%; order: 3; height: 0; margin-bottom: -8px; }
  .publish { padding: 7px 10px; }
  .username { max-width: 4em; }
}
@media (max-width: 420px) {
  .topbar-inner { gap: 6px 9px; }
  .nav { gap: 10px; }
  .brand { gap: 7px; }
  .brand-icon { width: 34px; height: 34px; border-radius: 11px 11px 11px 5px; }
  .brand-bag .el-icon { font-size: 12px; }
  .brand strong { font-size: 18px; }
  .brand small { font-size: 11px; }
  .publish { padding: 6px 8px; }
}
</style>
