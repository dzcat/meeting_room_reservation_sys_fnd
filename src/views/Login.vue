<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { authApi } from '../api'
import { setCurrentUser } from '../utils/auth'

const route = useRoute()
const router = useRouter()
const formRef = ref()
const loading = ref(false)
const form = reactive({
  username: '',
  password: '',
})
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

async function handleLogin() {
  try {
    await formRef.value.validate()
  } catch (e) {
    return
  }
  loading.value = true
  try {
    const res = await authApi.login({ username: form.username, password: form.password })
    setCurrentUser(res.data)
    ElMessage.success('登录成功')
    router.push(route.query.redirect || '/')
  } catch (e) {
    // 错误提示由 axios 拦截器统一处理
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <el-card class="auth-card" shadow="always">
      <h1 class="auth-title">会议室预定系统</h1>
      <p class="auth-subtitle">登录后可以查看会议室并提交预定申请</p>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @keyup.enter="handleLogin">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="请输入密码" />
        </el-form-item>
        <el-button type="primary" class="auth-button" :loading="loading" @click="handleLogin">登录</el-button>
      </el-form>
      <div class="auth-link">
        还没有账号？
        <el-button link type="primary" @click="router.push('/register')">去注册</el-button>
        <el-button link @click="router.push('/')">看看首页公告</el-button>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #e8f0ff, #f7f9fc);
  padding: 20px;
}
.auth-card {
  width: 400px;
  max-width: 100%;
}
.auth-title {
  text-align: center;
  margin: 0 0 8px;
  font-size: 22px;
  color: #303133;
}
.auth-subtitle {
  text-align: center;
  color: #909399;
  font-size: 13px;
  margin: 0 0 20px;
}
.auth-button {
  width: 100%;
  margin-top: 4px;
}
.auth-link {
  margin-top: 16px;
  text-align: center;
  font-size: 13px;
  color: #606266;
}
</style>
