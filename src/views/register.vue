<template>
  <div class="register-page">
    <div class="register-container">
      <div class="register-card">
        <h1 class="register-title">注册</h1>

        <el-form
          ref="formRef"
          label-position="top"
          :model="form"
          :rules="rules"
          status-icon
          class="register-form"
          @submit.prevent="handleRegister"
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

          <el-form-item label="邮箱" prop="email">
            <el-input
              v-model="form.email"
              autocomplete="email"
              placeholder="请输入邮箱"
              size="large"
              :prefix-icon="Message"
            />
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              autocomplete="new-password"
              type="password"
              placeholder="请输入密码"
              size="large"
              :prefix-icon="Lock"
              show-password
            />
          </el-form-item>

          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input
              v-model="form.confirmPassword"
              autocomplete="new-password"
              type="password"
              placeholder="请确认密码"
              size="large"
              :prefix-icon="Lock"
              show-password
            />
          </el-form-item>

          <el-form-item label="学院名称" prop="school">
            <el-input
              v-model.trim="form.school"
              autocomplete="organization"
              placeholder="请输入学院名称"
              size="large"
              :prefix-icon="School"
            />
          </el-form-item>

          <el-form-item label="学号" prop="studentId">
            <el-input
              v-model="form.studentId"
              autocomplete="off"
              placeholder="请输入学号"
              size="large"
              :prefix-icon="Postcard"
            />
          </el-form-item>

          <el-form-item>
            <el-checkbox v-model="agreeTerms">
              我已阅读并同意
              <a href="#" @click.prevent class="terms-link">《用户协议》</a>
              和
              <a href="#" @click.prevent class="terms-link">《隐私政策》</a>
            </el-checkbox>
          </el-form-item>

          <el-form-item>
            <el-button
              type="primary"
              size="large"
              :loading="loading"
              :disabled="!agreeTerms"
              class="register-button"
              native-type="submit"
            >
              注册
            </el-button>
          </el-form-item>
        </el-form>

        <div class="login-link">
          已有账号？
          <router-link :to="{ name: 'login', query: { redirect: route.query.redirect } }">立即登录</router-link>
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
const User = ElementIcons.User
const Lock = ElementIcons.Lock
const Message = ElementIcons.Message
const School = ElementIcons.School
const Postcard = ElementIcons.Postcard
import { register } from '../api/index'

const router = useRouter()
const route = useRoute()

const formRef = ref(null)
const loading = ref(false)
const agreeTerms = ref(false)

const form = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  school: '',
  studentId: '',
})

const validateConfirmPassword = (rule, value, callback) => {
  if (value !== form.password) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度为3-20个字符', trigger: 'blur' },
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少为6位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' },
  ],
  school: [{ required: true, message: '请输入学院名称', trigger: 'blur' }],
  studentId: [{ required: true, message: '请输入学号', trigger: 'blur' }],
}

const handleRegister = async () => {
  if (loading.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  if (!agreeTerms.value) {
    ElMessage.warning('请阅读并同意用户协议')
    return
  }

  loading.value = true
  try {
    const result = await register(form)
    ElMessage.success(result.message)
    router.replace({ name: 'login', query: { redirect: route.query.redirect } })
  } catch {
    // 接口错误由响应拦截器统一提示
  } finally {
    loading.value = false
  }
}
</script>

<style lang="less" scoped src="../assets/auth.less"></style>
