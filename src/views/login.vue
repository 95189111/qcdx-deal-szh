<template>
    <div class="login-page">
        <div class="login-container">
            <div class="login-card">
                <el-form
                  ref="formRef"
                  :model="form"
                  :rules="rules"
                  class="login-form"
                  @submit.prevent="handleLogin"
                >
                  <el-form-item prop="username">
                    <el-input
                      v-model="form.username"
                      placeholder="请输入用户名"
                      size="large"
                    />
                  </el-form-item>

                  <el-form-item prop="password">
                    <el-input
                      v-model="form.password"
                      type="password"
                      placeholder="请输入密码"
                      size="large"
                      show-password
                    />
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
            </div>
        </div>
    </div>
</template>

<script setup>
  import { ref, reactive } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage } from 'element-plus'
  import { useUserStore } from '@/stores/user'
  import { login } from "../api"

  const router = useRouter()
  const userStore = useUserStore()

  const formRef = ref(null)
  const loading = ref(false);

  const form = reactive({
    username: '',
    password: '',
  });

  const rules = {
    username: [{ required: true, message: '请输入用户名', trigger: 'blur'}],
    password: [{ required: true, message: '请输入密码', trigger: 'blur'}],
  };

  const handleLogin = async () => {
    const valid = await formRef.value.validate().catch(() => false);
    if(!valid) return;

    try{
        const response = await login(form);
        userStore.setUserInfo(response.data.userInfo);
        router.push('/');
        ElMessage.success('登录成功');
    } finally {
        loading.value = false;
    };
  }
</script>

<style lang="less" scoped src="../assets/auth.less"></style>