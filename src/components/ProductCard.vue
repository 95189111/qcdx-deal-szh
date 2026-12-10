<template>
  <div class="product-card" @click="goToDetail">
    <div class="image-wrapper">
      <img :src="publicImage(product.image)" :alt="product.title" />
      <div class="condition-tag">{{ product.condition }}</div>
    </div>

    <div class="card-content">
      <h3 class="title">{{ product.title }}</h3>

      <div class="price-info">
        <span class="current-price">¥{{ product.price }}</span>
        <span class="original-price">¥{{ product.originalPrice }}</span>
      </div>

      <div class="seller-info">
        <el-avatar :size="24" :src="publicImage(product.seller.avatar)" />
        <span class="seller-name">{{ product.seller.nickname }}</span>
      </div>

      <div class="meta-info">
        <span class="location">
          <el-icon><Location /></el-icon>
          {{ product.location }}
        </span>
        <span class="views">
          <el-icon><View /></el-icon>
          {{ product.viewCount }}
        </span>
      </div>

      <div class="action-buttons">
        <el-button
          :icon="isFavorited ? StarFilled : Star"
          circle
          :class="{ 'is-favorited': isFavorited }"
          @click.stop="handleToggleFavorite"
        />
        <el-button
          type="primary"
          :icon="ShoppingCart"
          circle
          @click.stop="handleAddToCart"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { publicImage } from '../assets/publicImage'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as ElementIcons from '@element-plus/icons-vue'

const Star = ElementIcons.Star
const StarFilled = ElementIcons.StarFilled
const ShoppingCart = ElementIcons.ShoppingCart
const Location = ElementIcons.Location
const View = ElementIcons.View

// 获取父组件传过来的商品数据
const props = defineProps({
  product: {
    type: Object,
    required: true
  }
})

// 点击卡片跳转至商品详情页面
const router = useRouter()
const goToDetail = () => {
  router.push(`/product/${props.product.id}`)
}

// 收藏状态切换
const isFavorited = ref(false)
const handleToggleFavorite = () => {
  isFavorited.value = !isFavorited.value
  ElMessage.success(isFavorited.value ? '已添加到收藏' : '已取消收藏')
}

// 加入购物车回调函数
const handleAddToCart = () => {
  ElMessage.success('已添加到购物车')
}
</script>

<style lang="less" scoped>
.product-card {
  background-color: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  transition: all 0.3s;
  cursor: pointer;

  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  }

  .image-wrapper {
    position: relative;
    width: 100%;
    height: 200px;
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .condition-tag {
      position: absolute;
      top: 10px;
      right: 10px;
      background-color: rgba(64, 158, 255, 0.9);
      color: white;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 12px;
    }
  }

  .card-content {
    padding: 15px;

    .title {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
      margin-bottom: 10px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .price-info {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;

      .current-price {
        font-size: 22px;
        font-weight: 600;
        color: #f56c6c;
      }

      .original-price {
        font-size: 13px;
        color: #909399;
        text-decoration: line-through;
      }
    }

    .seller-info {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;

      .seller-name {
        font-size: 13px;
        color: #606266;
      }
    }

    .meta-info {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
      font-size: 12px;
      color: #909399;

      .location,
      .views {
        display: flex;
        align-items: center;
        gap: 4px;
      }
    }

    .action-buttons {
      display: flex;
      justify-content: flex-end;
      gap: 10px;

      .is-favorited {
        color: #f56c6c;
      }
    }
  }
}
</style>
