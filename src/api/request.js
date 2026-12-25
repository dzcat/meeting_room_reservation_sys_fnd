import axios from 'axios'
import { ElMessage } from 'element-plus'

const request = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

// 成功时返回后端统一的 Result 对象，失败时统一提示
request.interceptors.response.use(
  (response) => {
    const res = response.data
    if (res && res.code === 0) {
      return res
    }
    const message = (res && res.message) || '请求失败'
    ElMessage.error(message)
    return Promise.reject(new Error(message))
  },
  (error) => {
    const status = error.response?.status
    const data = error.response?.data
    const message = (data && data.message) || '网络错误，请稍后重试'
    const url = error.config?.url || ''
    // 首次进入页面时检查登录态的 /auth/me 返回 401 不提示
    if (!(url === '/auth/me' && status === 401)) {
      ElMessage.error(message)
    }
    // 已登录状态下会话失效，回到登录页
    if (
      status === 401 &&
      url !== '/auth/me' &&
      url !== '/auth/login' &&
      url !== '/auth/register'
    ) {
      window.location.href = '/login'
    }
    return Promise.reject(new Error(message))
  }
)

export default request
