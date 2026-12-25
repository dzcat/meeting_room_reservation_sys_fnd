<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { authState, clearCurrentUser, isAdmin } from '../utils/auth'
import { authApi } from '../api'

const route = useRoute()
const router = useRouter()
const user = computed(() => authState.user)
const admin = computed(() => isAdmin())

async function handleLogout() {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', { type: 'warning' })
  } catch (e) {
    return
  }
  try {
    await authApi.logout()
  } catch (e) {
    // 会话可能已过期，这里忽略错误继续清理本地状态
  }
  clearCurrentUser()
  ElMessage.success('已退出登录')
  router.push('/')
}
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <div class="header-inner">
        <div class="brand" @click="router.push('/')">会议室预定系统</div>
        <el-menu
          :default-active="route.path"
          mode="horizontal"
          :ellipsis="false"
          router
          class="nav-menu"
        >
          <el-menu-item index="/">首页公告</el-menu-item>
          <template v-if="user">
            <el-menu-item index="/rooms">会议室预定</el-menu-item>
            <el-menu-item v-if="!admin" index="/my-bookings">我的预定</el-menu-item>
            <el-menu-item v-if="admin" index="/admin/bookings">预定审核</el-menu-item>
            <el-menu-item v-if="admin" index="/admin/rooms">会议室管理</el-menu-item>
            <el-menu-item v-if="admin" index="/admin/notices">公告管理</el-menu-item>
            <el-menu-item index="/profile">个人资料</el-menu-item>
          </template>
        </el-menu>
        <div class="user-area">
          <template v-if="user">
            <span class="user-name">{{ user.realName || user.username }}</span>
            <el-tag size="small" :type="admin ? 'warning' : 'info'">{{ admin ? '管理员' : '普通用户' }}</el-tag>
            <el-button link type="primary" @click="handleLogout">退出</el-button>
          </template>
          <template v-else>
            <el-button
              type="primary"
              size="small"
              @click="router.push({ path: '/login', query: { redirect: route.fullPath } })"
            >登录</el-button>
            <el-button size="small" @click="router.push('/register')">注册</el-button>
          </template>
        </div>
      </div>
    </header>
    <main class="app-main">
      <router-view />
    </main>
    <footer class="app-footer">会议室预定系统</footer>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.app-header {
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  position: sticky;
  top: 0;
  z-index: 10;
}
.header-inner {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 16px;
  height: 60px;
  display: flex;
  align-items: center;
  gap: 20px;
}
.brand {
  font-size: 18px;
  font-weight: 700;
  color: #409eff;
  cursor: pointer;
  white-space: nowrap;
}
.nav-menu {
  flex: 1;
  border-bottom: none;
  height: 60px;
}
.user-area {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}
.user-name {
  font-size: 14px;
  color: #303133;
}
.app-main {
  flex: 1;
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 20px 16px 40px;
}
.app-footer {
  text-align: center;
  color: #a8abb2;
  font-size: 12px;
  padding: 16px 0;
}
</style>
