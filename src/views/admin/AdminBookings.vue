<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as echarts from 'echarts'
import { bookingApi, roomApi } from '../../api'
import { bookingStatus } from '../../utils/status'

const list = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const loading = ref(false)

const rejectVisible = ref(false)
const rejecting = ref(false)
const rejectTarget = ref(null)
const auditMsg = ref('')

// 时间线图：横轴一周时间，纵轴会议室，每条预定画一个色块
const chartRef = ref(null)
const rooms = ref([])
const weekBookings = ref([])
const weekLoading = ref(false)
const selectedDate = ref(formatDate(new Date()))
const weekRangeText = ref('')
const statusList = [0, 1, 4]
const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

let chart = null

function pad(value) {
  return String(value).padStart(2, '0')
}

function formatDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function parseDateTime(text) {
  return new Date(String(text).replace(' ', 'T')).getTime()
}

function getWeekRange(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const monday = new Date(y, m - 1, d + diff)
  const nextMonday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7)
  return { monday, nextMonday }
}

function buildWeekRangeText(monday, nextMonday) {
  const sunday = new Date(nextMonday.getFullYear(), nextMonday.getMonth(), nextMonday.getDate() - 1)
  return `${formatDate(monday)}（${weekNames[monday.getDay()]}）至 ${formatDate(sunday)}（${weekNames[sunday.getDay()]}）`
}

function shiftDate(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number)
  return formatDate(new Date(y, m - 1, d + days))
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]))
}

async function loadRooms() {
  const res = await roomApi.list({ page: 1, size: 100 })
  rooms.value = res.data.list
}

async function loadWeek() {
  weekLoading.value = true
  try {
    const { monday, nextMonday } = getWeekRange(selectedDate.value)
    weekRangeText.value = buildWeekRangeText(monday, nextMonday)
    const startTime = `${formatDate(monday)} 00:00:00`
    const endTime = `${formatDate(nextMonday)} 00:00:00`
    const res = await bookingApi.schedule({ startTime, endTime })
    weekBookings.value = res.data || []
    await nextTick()
    renderChart(monday, nextMonday)
  } catch (e) {
    // 错误提示由拦截器统一处理
  } finally {
    weekLoading.value = false
  }
}

function renderChart(monday, nextMonday) {
  if (!chartRef.value) return
  if (!chart) {
    chart = echarts.init(chartRef.value)
  }
  const roomIndex = new Map(rooms.value.map((room, index) => [room.id, index]))
  const roomNames = rooms.value.map((room) => room.roomName || '未命名')
  const data = weekBookings.value
    .filter((b) => roomIndex.has(b.roomId))
    .map((b) => ({
      value: [roomIndex.get(b.roomId), parseDateTime(b.startTime), parseDateTime(b.endTime), b.status],
      itemStyle: { color: bookingStatus(b.status).color },
      booking: b,
    }))

  chart.setOption({
    grid: { left: 20, right: 24, top: 16, bottom: 64, containLabel: true },
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: (params) => {
        const item = params.data && params.data.booking ? params.data : data[params.dataIndex]
        const b = item && item.booking
        if (!b) return ''
        const st = bookingStatus(b.status)
        const applicant = b.realName || b.username || '-'
        return [
          `<b>${escapeHtml(b.roomName || '未命名')}</b>`,
          `${escapeHtml(b.startTime)} ～ ${escapeHtml(b.endTime)}`,
          `申请人：${escapeHtml(applicant)}`,
          `用途：${escapeHtml(b.purpose || '-')}`,
          `状态：<span style="color:${st.color}">${escapeHtml(st.text)}</span>`,
        ].join('<br/>')
      },
    },
    xAxis: {
      type: 'time',
      min: monday.getTime(),
      // 截止到周日最后一毫秒，避免横轴末尾多显示下周一的刻度
      max: nextMonday.getTime() - 1,
      axisLabel: {
        formatter: (value) => {
          const d = new Date(value)
          return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
        },
        hideOverlap: true,
      },
      splitLine: { show: true, lineStyle: { color: '#ebeef5' } },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: roomNames,
      axisTick: { show: false },
      axisLabel: { color: '#606266' },
      splitLine: { show: true, lineStyle: { color: '#f2f6fc' } },
    },
    dataZoom: [
      { type: 'inside', xAxisIndex: 0 },
      { type: 'slider', xAxisIndex: 0, height: 16, bottom: 12, start: 0, end: 100, brushSelect: false },
    ],
    series: [
      {
        type: 'custom',
        renderItem: (params, api) => {
          const roomIdx = api.value(0)
          const start = api.coord([api.value(1), roomIdx])
          const end = api.coord([api.value(2), roomIdx])
          const barHeight = api.size([0, 1])[1] * 0.55
          const rect = echarts.graphic.clipRectByRect(
            {
              x: start[0],
              y: start[1] - barHeight / 2,
              width: Math.max(end[0] - start[0], 2),
              height: barHeight,
            },
            {
              x: params.coordSys.x,
              y: params.coordSys.y,
              width: params.coordSys.width,
              height: params.coordSys.height,
            }
          )
          return rect && { type: 'rect', shape: rect, style: api.style() }
        },
        encode: { x: [1, 2], y: 0 },
        data,
      },
    ],
  }, true)
}

function handleResize() {
  if (chart) chart.resize()
}

function changeWeek(days) {
  selectedDate.value = shiftDate(selectedDate.value, days)
  loadWeek()
}

function goThisWeek() {
  selectedDate.value = formatDate(new Date())
  loadWeek()
}

async function load() {
  loading.value = true
  try {
    const res = await bookingApi.my({ page: page.value, size: size.value })
    list.value = res.data.list
    total.value = res.data.total
  } finally {
    loading.value = false
  }
}

function handlePageChange(p) {
  page.value = p
  load()
}

async function handleApprove(row) {
  try {
    await ElMessageBox.confirm(
      `确定通过 ${row.realName || row.username} 对「${row.roomName || '未命名'}」${row.startTime} 的预定申请吗？`,
      '通过审核',
      { type: 'warning' }
    )
  } catch (e) {
    return
  }
  try {
    await bookingApi.audit(row.id, { status: 1 })
    ElMessage.success('已通过审核')
    load()
    loadWeek()
  } catch (e) {
    // 错误提示由拦截器统一处理
  }
}

function openReject(row) {
  rejectTarget.value = row
  auditMsg.value = ''
  rejectVisible.value = true
}

async function submitReject() {
  if (!auditMsg.value.trim()) {
    ElMessage.warning('驳回理由不能为空')
    return
  }
  if (auditMsg.value.length > 500) {
    ElMessage.warning('驳回理由不能超过500位')
    return
  }
  rejecting.value = true
  try {
    await bookingApi.audit(rejectTarget.value.id, { status: 2, auditMsg: auditMsg.value })
    ElMessage.success('已驳回该申请')
    rejectVisible.value = false
    load()
    loadWeek()
  } catch (e) {
    // 错误提示由拦截器统一处理
  } finally {
    rejecting.value = false
  }
}

onMounted(async () => {
  window.addEventListener('resize', handleResize)
  try {
    await loadRooms()
  } catch (e) {
    // 会议室加载失败时时间线为空，错误提示由拦截器统一处理
  }
  loadWeek()
  load()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  if (chart) {
    chart.dispose()
    chart = null
  }
})
</script>

<template>
  <div class="audit-page">
    <div class="panel">
      <div class="chart-header">
        <h2 class="page-title" style="margin-bottom: 0">会议室使用情况</h2>
        <div class="week-controls">
          <el-button @click="changeWeek(-7)">上一周</el-button>
          <el-date-picker
            v-model="selectedDate"
            type="date"
            value-format="YYYY-MM-DD"
            :clearable="false"
            style="width: 140px"
            @change="loadWeek"
          />
          <el-button @click="changeWeek(7)">下一周</el-button>
          <el-button @click="goThisWeek">本周</el-button>
        </div>
      </div>
      <div class="chart-sub muted">{{ weekRangeText }}　滚轮缩放或拖动滑块可放大查看短预定</div>
      <div class="chart-legend">
        <span v-for="s in statusList" :key="s" class="legend-item">
          <i :style="{ backgroundColor: bookingStatus(s).color }"></i>{{ bookingStatus(s).text }}
        </span>
        <span class="muted">驳回、已取消的预定不显示</span>
      </div>
      <div ref="chartRef" class="timeline-chart" v-loading="weekLoading"></div>
      <div v-if="!weekLoading && weekBookings.length === 0" class="muted">本周暂无待审核、审核通过或已完成的预定</div>
    </div>

    <div class="panel">
      <h2 class="page-title">预定审核</h2>
      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column label="申请人" min-width="130">
          <template #default="{ row }">
            <div>{{ row.realName || row.username }}</div>
            <div class="muted">{{ row.username }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="roomName" label="会议室" min-width="130">
          <template #default="{ row }">{{ row.roomName || '-' }}</template>
        </el-table-column>
        <el-table-column label="使用时间" min-width="210">
          <template #default="{ row }">
            <div>{{ row.startTime }}</div>
            <div class="muted">至 {{ row.endTime }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="purpose" label="用途" min-width="110">
          <template #default="{ row }">{{ row.purpose || '-' }}</template>
        </el-table-column>
        <el-table-column prop="participantNum" label="人数" width="70">
          <template #default="{ row }">{{ row.participantNum ?? '-' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="bookingStatus(row.status).type">{{ bookingStatus(row.status).text }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="auditMsg" label="审核意见" min-width="130">
          <template #default="{ row }">{{ row.auditMsg || '-' }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="申请时间" width="170" />
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <template v-if="row.status === 0">
              <el-button type="success" size="small" @click="handleApprove(row)">通过</el-button>
              <el-button type="danger" size="small" @click="openReject(row)">驳回</el-button>
            </template>
            <span v-else class="muted">已处理</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-bar">
        <el-pagination
          layout="total, prev, pager, next"
          :total="total"
          :page-size="size"
          :current-page="page"
          @current-change="handlePageChange"
        />
      </div>

      <el-dialog v-model="rejectVisible" title="驳回预定申请" width="460px">
        <p class="muted" style="margin-top: 0">
          申请人：{{ rejectTarget ? (rejectTarget.realName || rejectTarget.username) : '' }}，
          会议室：{{ rejectTarget?.roomName || '未命名' }}，时间：{{ rejectTarget?.startTime }}
        </p>
        <el-input
          v-model="auditMsg"
          type="textarea"
          :rows="4"
          maxlength="500"
          show-word-limit
          placeholder="请填写驳回理由（必填）"
        />
        <template #footer>
          <el-button @click="rejectVisible = false">取消</el-button>
          <el-button type="danger" :loading="rejecting" @click="submitReject">确认驳回</el-button>
        </template>
      </el-dialog>
    </div>
  </div>
</template>

<style scoped>
.audit-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.week-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.chart-sub {
  margin: 6px 0 8px;
}
.chart-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  margin-bottom: 8px;
  font-size: 13px;
  color: #606266;
}
.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.legend-item i {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 2px;
}
.timeline-chart {
  width: 100%;
  height: 400px;
}
</style>
