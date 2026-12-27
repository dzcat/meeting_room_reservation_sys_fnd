// 状态统一语义色：通过、启用、发布为绿色；驳回、停用、下架为红色；待处理橙色，取消灰色，完成蓝色
export const STATUS_COLORS = {
  warning: '#e6a23c',
  success: '#67c23a',
  danger: '#f56c6c',
  info: '#909399',
  primary: '#409eff',
}

// 预定状态，页面标签和后续 ECharts 图表共用文案与颜色
export const BOOKING_STATUS = {
  0: { text: '待审核', type: 'warning', color: STATUS_COLORS.warning },
  1: { text: '审核通过', type: 'success', color: STATUS_COLORS.success },
  2: { text: '审核驳回', type: 'danger', color: STATUS_COLORS.danger },
  3: { text: '已取消', type: 'info', color: STATUS_COLORS.info },
  4: { text: '已完成', type: 'primary', color: STATUS_COLORS.primary },
}

// 会议室状态
export const ROOM_STATUS = {
  1: { text: '启用', type: 'success', color: STATUS_COLORS.success },
  0: { text: '停用', type: 'danger', color: STATUS_COLORS.danger },
}

// 公告状态
export const NOTICE_STATUS = {
  1: { text: '已发布', type: 'success', color: STATUS_COLORS.success },
  0: { text: '已下架', type: 'danger', color: STATUS_COLORS.danger },
}

function pick(map, status) {
  return map[status] || { text: status, type: 'info', color: STATUS_COLORS.info }
}

export function bookingStatus(status) {
  return pick(BOOKING_STATUS, status)
}

export function roomStatus(status) {
  return pick(ROOM_STATUS, status)
}

export function noticeStatus(status) {
  return pick(NOTICE_STATUS, status)
}
