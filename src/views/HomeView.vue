<script setup>
import { ref, onMounted } from 'vue'
import { getBanners } from '../api/index'
import * as icons from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import ProductCard from '@/components/ProductCard.vue'
import { getLatestProducts } from '../api/index'
import { publicImage } from '../assets/publicImage'

// 获取顶部轮播图数据
const banners = ref([])
const getBannersData = async () => {
  const result = await getBanners()
  banners.value = result.data
}

onMounted(() => {
  getBannersData()
})

// 商品分类数据（图标使用 Element Plus 内置字体图标）
const categories = ref([
  { name: '数码产品', icon: icons.Mouse },
  { name: '图书教材', icon: icons.Reading },
  { name: '交通工具', icon: icons.Bicycle },
  { name: '生活用品', icon: icons.House },
  { name: '服饰鞋包', icon: icons.ShoppingBag },
])

// 点击分类卡片跳转到商品列表页，并带上分类参数
const router = useRouter()
const goToCategoryPage = (name) => {
  router.push(`/product-list?category=${name}`)
}

// 获取最新商品数据
const latestProducts = ref([])
const loadLatestProducts = async () => {
  const result = await getLatestProducts()
  latestProducts.value = result.data
}
onMounted(() => {
  loadLatestProducts()
})
</script>

<template>
  <div class="home-page">
    <div class="banner-section">
      <el-carousel :interval="4000" type="card" height="300px">
        <el-carousel-item v-for="banner in banners" :key="banner.id">
          <img class="banner-image" :src="publicImage(banner.image)" :alt="banner.title" />
        </el-carousel-item>
      </el-carousel>
    </div>
    <div class="container">
      <div class="category-section">
        <h2 class="section-title">商品分类</h2>
        <div class="category-grid">
          <div
            v-for="category in categories"
            :key="category.name"
            class="category-item"
            @click="goToCategoryPage(category.name)"
          >
            <div class="category-icon">
              <el-icon :size="40"><component :is="category.icon" /></el-icon>
            </div>
            <span class="category-name">{{ category.name }}</span>
          </div>
        </div>
      </div>

      <div class="products-section">
        <div class="section-header">
          <h2 class="section-title">最新商品</h2>
          <router-link to="/product-list" class="view-more">查看更多</router-link>
        </div>
        <div v-if="latestProducts.length > 0" class="products-grid">
          <ProductCard
            v-for="product in latestProducts"
            :key="product.id"
            :product="product"
          />
        </div>
        <div v-else class="empty-products">
          <el-empty description="暂无商品" />
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="less" scoped>
.container {
  width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.section-title {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 30px;
  padding-left: 15px;
  border-left: 4px solid #409eff;
}

.category-section {
  padding: 40px 0;

  .category-grid {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 20px;

    .category-item {
      background-color: white;
      border-radius: 8px;
      padding: 30px 20px;
      text-align: center;
      cursor: pointer;
      transition: all 0.3s;
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);

      &:hover {
        transform: translateY(-5px);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);

        .category-icon {
          color: #409eff;
        }
      }

      .category-icon {
        color: #606266;
        margin-bottom: 15px;
        transition: color 0.3s;
      }

      .category-name {
        font-size: 16px;
        color: #303133;
        font-weight: 500;
      }
    }
  }
}

.home-page {
  .banner-section {
    width: 1200px;
    max-width: 100%;
    margin: 0 auto;
    padding: 20px 0;

    .banner-image {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 8px;
    }

    :deep(.el-carousel__item--card) {
      border-radius: 8px;
      overflow: hidden;
    }
  }
}

@media (prefers-reduced-motion: no-preference) {
  .banner-section :deep(.el-carousel__item.is-active) .banner-image {
    animation: banner-zoom 4s ease-out both;
  }
}

@keyframes banner-zoom {
  from { transform: scale(1); }
  to { transform: scale(1.05); }
}
.products-section {
  padding: 40px 0;

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .view-more {
      color: #409EFF;
      font-size: 14px;
      text-decoration: none;
    }
  }

  .products-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
  }

  .empty-products {
    padding: 60px 0;
    text-align: center;
  }
}
</style>
