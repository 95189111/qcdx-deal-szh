<template>
  <header class="header">
    <div class="container header-content">
      <div class="logo" @click="goHome">
        <h1>汽车大学二手交易平台</h1>
      </div>
      <div class="search-area">
        <el-input placeholder="搜索商品" size="large" clearable />
      </div>
      <nav class="nav-menu">
        <router-link to="/" class="nav-item">首页</router-link>
        <router-link to="/publish" class="nav-item">发布商品</router-link>
        <router-link to="/cart" class="nav-item">购物车</router-link>
        <router-link to="/favorites" class="nav-item">收藏</router-link>
      </nav>

      
      <div class="user-area">
        <template v-if="isLoggedIn">
          <el-dropdown trigger="hover" @command="handleUserCommand">
            <span class="user-dropdown">
              <el-avatar :size="36" :src="publicImage(userInfo?.avatar)" />
              <span class="username">{{ userInfo?.nickname }}</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
        <template v-else>
          <router-link to="/login">
            <el-button type="primary">登录</el-button>
          </router-link>
          <router-link to="/register">
            <el-button>注册</el-button>
          </router-link>
        </template>
      </div>
    </div>
  </header>
</template>

<script setup>
import { publicImage } from '../assets/publicImage'
import { useRouter } from 'vue-router'
import{computed,ref} from 'vue'
import { useUserStore } from '../stores/user'
const router = useRouter()
const userStore = useUserStore()
const searchkeyword=ref('')
const isLoggedIn = computed(() => userStore.isLoggedIn())
const userInfo = computed(() => userStore.userInfo)
const handleUserCommand = (command) => {
  if (command === 'logout') {
    userStore.setUserInfo(null)
  }
}
const goHome = () => {
  router.push('/')
}
</script>

<style lang="less" scoped>
.header {
    background-color: white;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    position: sticky;
    top: 0;
    z-index: 1000;

    .header-content{
        display: flex;
        align-items: center;
        padding: 15px 20px;
        max-width: 1400px;
        margin: 0 auto;
    }

    .logo{
        cursor: pointer;
        margin-right: 40px;
    }

    h1{
        font-size: 28px;
        font-weight: 700;
        color: #409eff;
        margin: 0;
    }

    .search-area{
        flex: 1;
        max-width: 500px;
        margin-right: 40px;

        :deep(.el-input__wrapper){
            border-radius: 20px;
        }
    }
}

  .nav-menu{
    display: flex;
    align-items: center;
    gap: 30px;
    margin-right: 30px;

    .nav-item{
        font-size: 16px;
        color: #606266;
        text-decoration: none;
        padding: 8px 0;
        position: relative;
        transition: color 0.3s;

        &:hover{
            color: #409eff;
        }

        &.router-link-active{
            color: #409eff;
            font-weight: 500;

            &::after{
                content: "";
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                height: 2px;
                background-color: #409eff;
            }
        }
    }
}

.user-area {
  display: flex;
  align-items: center;
  gap: 15px;
  .user-dropdown {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
  }
  .username {
    font-size: 14px;
    color: #303133;
    max-width: 100px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  a {
    text-decoration: none;
  }
}
</style>
