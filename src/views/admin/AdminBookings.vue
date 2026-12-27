<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { bookingApi } from '../../api'
import { bookingStatus } from '../../utils/status'
import BookingTimeline from '../../components/BookingTimeline.vue'

const list = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const loading = ref(false)
const timelineRef = ref(null)

const rejectVisible = ref(false)
const rejecting = ref(false)
const rejectTarget = ref(null)
const auditMsg = ref('')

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
    timelineRef.value?.refresh()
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
    timelineRef.value?.refresh()
  } catch (e) {
    // 错误提示由拦截器统一处理
  } finally {
    rejecting.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="audit-page">
    <BookingTimeline ref="timelineRef" />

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
</style>
