<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-card">
        <h2 class="login-title">注册账号</h2>
        <el-form ref="formRef" :model="form" :rules="rules" class="login-form" @submit.prevent="handleRegister">
          <el-form-item prop="username">
            <el-input v-model.trim="form.username" size="large" placeholder="请输入用户名" autocomplete="username" />
          </el-form-item>
          <el-form-item prop="password">
            <el-input v-model="form.password" type="password" size="large" placeholder="请输入密码" autocomplete="new-password" show-password />
          </el-form-item>
          <el-form-item prop="confirmPassword">
            <el-input v-model="form.confirmPassword" type="password" size="large" placeholder="请再次输入密码" autocomplete="new-password" show-password />
          </el-form-item>
          <el-button type="primary" native-type="submit" class="login-button" :loading="loading">注册</el-button>
        </el-form>
        <router-link to="/login">已有账号？去登录</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { register } from '../api'

const router = useRouter()
const formRef = ref(null)
const loading = ref(false)
const form = reactive({ username: '', password: '', confirmPassword: '' })
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, whitespace: true, message: '请输入密码', trigger: 'blur' }],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    {
      validator: (_rule, value, done) => {
        done(value === form.password ? undefined : new Error('两次输入的密码不一致'))
      },
      trigger: 'blur'
    }
  ]
}

const handleRegister = async () => {
  if (loading.value) return
  loading.value = true
  try {
    if (!await formRef.value.validate().catch(() => false)) return
    await register({ username: form.username, password: form.password })
    ElMessage.success('注册成功，请登录')
    await router.push('/login')
  } catch {
    // 接口错误由响应拦截器提示
  } finally {
    loading.value = false
  }
}
</script>

<style lang="less" scoped src="../assets/auth.less"></style>
<style scoped>
.login-card > a {
  display: inline-block;
  margin-top: 16px;
  color: #409eff;
}
</style>
