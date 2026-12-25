<script setup>
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { authApi } from '../api'
import { authState, setCurrentUser } from '../utils/auth'

const formRef = ref()
const saving = ref(false)
const form = reactive({
  realName: authState.user?.realName || '',
  phone: authState.user?.phone || '',
  email: authState.user?.email || '',
})
const rules = {
  realName: [{ required: true, message: '请输入真实姓名', trigger: 'blur' }],
  phone: [{ max: 20, message: '手机号不能超过20位', trigger: 'blur' }],
  email: [{ max: 100, message: '邮箱不能超过100位', trigger: 'blur' }],
}

async function handleSave() {
  try {
    await formRef.value.validate()
  } catch (e) {
    return
  }
  saving.value = true
  try {
    const res = await authApi.updateProfile({
      realName: form.realName,
      phone: form.phone,
      email: form.email,
    })
    setCurrentUser(res.data)
    ElMessage.success('个人资料已更新')
  } catch (e) {
    // 错误提示由拦截器统一处理
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="panel profile-panel">
    <h2 class="page-title">个人资料</h2>
    <el-descriptions :column="1" border class="profile-info">
      <el-descriptions-item label="用户名">{{ authState.user?.username }}</el-descriptions-item>
      <el-descriptions-item label="角色">
        <el-tag :type="authState.user?.role === 1 ? 'warning' : 'info'">
          {{ authState.user?.role === 1 ? '管理员' : '普通用户' }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="注册时间">{{ authState.user?.createTime }}</el-descriptions-item>
    </el-descriptions>

    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px" class="profile-form">
      <el-form-item label="真实姓名" prop="realName">
        <el-input v-model="form.realName" placeholder="请输入真实姓名" />
      </el-form-item>
      <el-form-item label="手机号" prop="phone">
        <el-input v-model="form.phone" placeholder="选填" />
      </el-form-item>
      <el-form-item label="邮箱" prop="email">
        <el-input v-model="form.email" placeholder="选填" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="saving" @click="handleSave">保存修改</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<style scoped>
.profile-panel {
  max-width: 680px;
}
.profile-info {
  margin-bottom: 24px;
}
.profile-form {
  max-width: 460px;
}
</style>
