import request from './request'

export const authApi = {
  register: (data) => request.post('/auth/register', data),
  login: (data) => request.post('/auth/login', data),
  logout: () => request.post('/auth/logout'),
  me: () => request.get('/auth/me'),
  updateProfile: (data) => request.put('/auth/profile', data),
}

export const roomApi = {
  list: (params) => request.get('/rooms', { params }),
  save: (data) => request.post('/admin/rooms/save', data),
  remove: (id) => request.delete(`/admin/rooms/${id}`),
}

export const bookingApi = {
  submit: (data) => request.post('/booking', data),
  my: (params) => request.get('/booking/my', { params }),
  schedule: (params) => request.get('/booking/schedule', { params }),
  cancel: (id) => request.post(`/booking/${id}/cancel`),
  audit: (id, data) => request.post(`/admin/booking/${id}/audit`, data),
}

export const noticeApi = {
  list: (params) => request.get('/notices', { params }),
  adminList: (params) => request.get('/admin/notices', { params }),
  save: (data) => request.post('/admin/notices/save', data),
  remove: (id) => request.delete(`/admin/notices/${id}`),
}
