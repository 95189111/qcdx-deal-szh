import { createRouter, createWebHistory, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import Login from '../views/login.vue'
import Register from '../views/register.vue'

import ProductDetail from '../views/ProductDetail.vue'
import ProductList from '../views/ProductList.vue'
import Publish from '../views/Publish.vue'
import { useUserStore } from '../stores/user'
const CollectionView = () => import('../views/CollectionView.vue')

const router = createRouter({
  history: import.meta.env.BASE_URL === '/'
    ? createWebHistory('/')
    : createWebHashHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if ([to.name, from.name].some(name => name === 'product-chat' || name === 'platform-support')) {
      return savedPosition || { top: 0 }
    }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/login',
      name: 'login',
      component: Login
    },
    {
      path: '/register',
      name: 'register',
      component: Register
    },
    { path: '/product-list', name: 'product-list', component: ProductList },
    { path: '/product/:id', name: 'product-detail', component: ProductDetail },
    { path: '/product/:id/chat', name: 'product-chat', props: true,
      component: () => import('../views/SellerChat.vue'), meta: { standalone: true } },
    { path: '/support', name: 'platform-support', component: () => import('../views/PlatformSupport.vue') },
    { path: '/publish', name: 'publish', component: Publish, meta: { requiresAuth: true } },
    { path: '/cart', name: 'cart', component: CollectionView },
    { path: '/favorites', name: 'favorites', component: CollectionView },
    {
      path: '/user',
      name: 'user',
      component: () => import('../views/UserCenter.vue'),
      meta: { requiresAuth: true },
    },
  ]
})

router.beforeEach(to => {
  if (to.meta.requiresAuth && !useUserStore().isLoggedIn()) {
    return { name: 'login', query: { redirect: to.fullPath }, replace: true }
  }
})

export default router
