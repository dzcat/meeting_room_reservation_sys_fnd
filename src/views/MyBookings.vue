<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { bookingApi } from '../api'
import { isAdmin } from '../utils/auth'

const router = useRouter()
const list = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const loading = ref(false)

const statusMap = {
  0: { text: '待审核', type: 'warning' },
  1: { text: '审核通过', type: 'success' },
  2: { text: '审核驳回', type: 'danger' },
  3: { text: '已取消', type: 'info' },
  4: { text: '已完成', type: 'info' },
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

function canCancel(row) {
  if (row.status !== 0 && row.status !== 1) return false
  const start = new Date(row.startTime.replace(' ', 'T')).getTime()
  return start > Date.now()
}

async function handleCancel(row) {
  try {
    await ElMessageBox.confirm(
      `确定取消会议室「${row.roomName || '未命名'}」${row.startTime} 的预定吗？`,
      '取消预定',
      { type: 'warning' }
    )
  } catch (e) {
    return
  }
  try {
    await bookingApi.cancel(row.id)
    ElMessage.success('已取消预定')
    load()
  } catch (e) {
    // 错误提示由拦截器统一处理
  }
}

onMounted(() => {
  if (isAdmin()) {
    router.replace('/admin/bookings')
    return
  }
  load()
})
</script>

<template>
  <div class="panel">
    <h2 class="page-title">我的预定</h2>
    <el-table v-loading="loading" :data="list" stripe>
      <el-table-column prop="roomName" label="会议室" min-width="140">
        <template #default="{ row }">{{ row.roomName || '-' }}</template>
      </el-table-column>
      <el-table-column label="使用时间" min-width="210">
        <template #default="{ row }">
          <div>{{ row.startTime }}</div>
          <div class="muted">至 {{ row.endTime }}</div>
        </template>
      </el-table-column>
      <el-table-column prop="purpose" label="用途" min-width="120">
        <template #default="{ row }">{{ row.purpose || '-' }}</template>
      </el-table-column>
      <el-table-column prop="participantNum" label="人数" width="80">
        <template #default="{ row }">{{ row.participantNum ?? '-' }}</template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="statusMap[row.status]?.type || 'info'">{{ statusMap[row.status]?.text || row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="auditMsg" label="审核意见" min-width="140">
        <template #default="{ row }">{{ row.auditMsg || '-' }}</template>
      </el-table-column>
      <el-table-column prop="createTime" label="申请时间" width="170" />
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <el-button v-if="canCancel(row)" type="danger" size="small" @click="handleCancel(row)">取消预定</el-button>
          <span v-else class="muted">—</span>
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
  </div>
</template>
