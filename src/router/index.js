import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'
import MainLayout from '../layouts/MainLayout.vue'
import Home from '../views/Home.vue'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import Rooms from '../views/Rooms.vue'
import MyBookings from '../views/MyBookings.vue'
import Profile from '../views/Profile.vue'
import AdminRooms from '../views/admin/AdminRooms.vue'
import AdminBookings from '../views/admin/AdminBookings.vue'
import AdminNotices from '../views/admin/AdminNotices.vue'
import { authState, loadCurrentUser } from '../utils/auth'

const routes = [
  {
    path: '/',
    component: MainLayout,
    children: [
      { path: '', name: 'home', component: Home },
      { path: 'rooms', name: 'rooms', component: Rooms, meta: { requiresAuth: true } },
      { path: 'my-bookings', name: 'myBookings', component: MyBookings, meta: { requiresAuth: true } },
      { path: 'profile', name: 'profile', component: Profile, meta: { requiresAuth: true } },
      { path: 'admin/rooms', name: 'adminRooms', component: AdminRooms, meta: { requiresAuth: true, admin: true } },
      { path: 'admin/bookings', name: 'adminBookings', component: AdminBookings, meta: { requiresAuth: true, admin: true } },
      { path: 'admin/notices', name: 'adminNotices', component: AdminNotices, meta: { requiresAuth: true, admin: true } },
    ],
  },
  { path: '/login', name: 'login', component: Login },
  { path: '/register', name: 'register', component: Register },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 进入需要登录的页面前先确认登录态和角色
router.beforeEach(async (to) => {
  if (!authState.loaded) {
    await loadCurrentUser()
  }
  if (to.meta.requiresAuth && !authState.user) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (to.meta.admin && authState.user?.role !== 1) {
    ElMessage.warning('无权限访问')
    return '/'
  }
  if ((to.path === '/login' || to.path === '/register') && authState.user) {
    return '/'
  }
  return true
})

export default router
