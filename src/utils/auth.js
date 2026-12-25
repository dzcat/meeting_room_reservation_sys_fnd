import { reactive } from 'vue'
import { authApi } from '../api'

// 当前登录用户，登录后从后端返回的 UserVO 写入
export const authState = reactive({
  user: null,
  loaded: false,
})

export async function loadCurrentUser() {
  try {
    const res = await authApi.me()
    authState.user = res.data
  } catch (e) {
    authState.user = null
  } finally {
    authState.loaded = true
  }
}

export function setCurrentUser(user) {
  authState.user = user
  authState.loaded = true
}

export function clearCurrentUser() {
  authState.user = null
}

export function isAdmin() {
  return authState.user?.role === 1
}
