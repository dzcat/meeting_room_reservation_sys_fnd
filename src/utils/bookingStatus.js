// 预定状态统一配置，页面标签和后续 ECharts 图表共用同一套文案与颜色
export const BOOKING_STATUS = {
  0: { text: '待审核', type: 'warning', color: '#e6a23c' },
  1: { text: '审核通过', type: 'success', color: '#67c23a' },
  2: { text: '审核驳回', type: 'danger', color: '#f56c6c' },
  3: { text: '已取消', type: 'info', color: '#909399' },
  4: { text: '已完成', type: 'primary', color: '#409eff' },
}

export function bookingStatus(status) {
  return BOOKING_STATUS[status] || { text: status, type: 'info', color: '#909399' }
}
