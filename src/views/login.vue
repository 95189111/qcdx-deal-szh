<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-card">
        <h1 class="login-title">登录</h1>

        <el-form
          ref="formRef"
          label-position="top"
          :model="form"
          :rules="rules"
          status-icon
          class="login-form"
          @submit.prevent="handleLogin"
        >
          <el-form-item label="用户名" prop="username">
            <el-input
              v-model.trim="form.username"
              autocomplete="username"
              placeholder="请输入用户名"
              size="large"
              :prefix-icon="User"
            />
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              autocomplete="current-password"
              type="password"
              placeholder="请输入密码"
              size="large"
              :prefix-icon="Lock"
              show-password
            />
          </el-form-item>

          <el-form-item>
            <div class="form-options">
              <el-checkbox v-model="rememberPassword">记住密码</el-checkbox>
              <a href="#" @click.prevent class="forgot-link">忘记密码？</a>
            </div>
          </el-form-item>

          <el-form-item>
            <el-button
              type="primary"
              size="large"
              :loading="loading"
              class="login-button"
              native-type="submit"
            >
              登录
            </el-button>
          </el-form-item>
        </el-form>

        <div class="register-link">
          还没有账号？
          <router-link :to="{ name: 'register', query: { redirect: route.query.redirect } }">立即注册</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as ElementIcons from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { login } from '../api'

const User = ElementIcons.User
const Lock = ElementIcons.Lock

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const formRef = ref(null)
const loading = ref(false)
const rememberPassword = ref(false)

const form = reactive({
  username: '',
  password: '',
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少为6位', trigger: 'blur' },
  ],
}

// 登录回调函数
const handleLogin = async () => {
  if (loading.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true

  try {
    const response = await login(form)
    userStore.setUserInfo(response.data.userInfo)
    const destination = route.query.redirect
    const returnPaths = ['/user', '/user?tab=purchases', '/cart', '/publish']
    const productDetail = typeof destination === 'string' && /^\/product\/(?:[0-9]+|local-[1-9]\d*)$/.test(destination)
    const support = typeof destination === 'string' && (destination === '/support' || destination.startsWith('/support?'))
    router.replace(returnPaths.includes(destination) || productDetail || support ? destination : '/')
    ElMessage.success('登录成功')
  } catch {
    // 接口错误由响应拦截器统一提示
  } finally {
    loading.value = false
  }
}
</script>

<style lang="less" scoped src="../assets/auth.less"></style>
