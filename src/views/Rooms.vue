<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { bookingApi, roomApi } from '../api'
import { roomStatus } from '../utils/status'
import BookingTimeline from '../components/BookingTimeline.vue'

const list = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const loading = ref(false)
const query = reactive({
  roomName: '',
  location: '',
  equipment: '',
  capacity: '',
  minCapacity: '',
})

const dialogVisible = ref(false)
const submitting = ref(false)
const currentRoom = ref(null)
const bookingFormRef = ref()
const bookingForm = reactive({
  startTime: '',
  endTime: '',
  purpose: '',
  participantNum: '',
})
const bookingRules = {
  startTime: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endTime: [{ required: true, message: '请选择结束时间', trigger: 'change' }],
}
const timelineRef = ref(null)

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, size: size.value }
    if (query.roomName) params.roomName = query.roomName
    if (query.location) params.location = query.location
    if (query.equipment) params.equipment = query.equipment
    if (query.capacity !== '') params.capacity = Number(query.capacity)
    if (query.minCapacity !== '') params.minCapacity = Number(query.minCapacity)
    const res = await roomApi.list(params)
    list.value = res.data.list
    total.value = res.data.total
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  if (query.capacity !== '' && Number.isNaN(Number(query.capacity))) {
    ElMessage.warning('容纳人数请输入数字')
    return
  }
  if (query.minCapacity !== '' && Number.isNaN(Number(query.minCapacity))) {
    ElMessage.warning('容纳人数下限请输入数字')
    return
  }
  page.value = 1
  load()
}

function handleReset() {
  Object.assign(query, { roomName: '', location: '', equipment: '', capacity: '', minCapacity: '' })
  handleSearch()
}

function handlePageChange(p) {
  page.value = p
  load()
}

function openBooking(room) {
  currentRoom.value = room
  Object.assign(bookingForm, { startTime: '', endTime: '', purpose: '', participantNum: '' })
  dialogVisible.value = true
}

async function submitBooking() {
  try {
    await bookingFormRef.value.validate()
  } catch (e) {
    return
  }
  if (bookingForm.participantNum !== '' && Number.isNaN(Number(bookingForm.participantNum))) {
    ElMessage.warning('参会人数请输入数字')
    return
  }
  submitting.value = true
  try {
    const data = {
      roomId: currentRoom.value.id,
      startTime: bookingForm.startTime,
      endTime: bookingForm.endTime,
      purpose: bookingForm.purpose || null,
    }
    if (bookingForm.participantNum !== '') {
      data.participantNum = Number(bookingForm.participantNum)
    }
    await bookingApi.submit(data)
    ElMessage.success('预定申请已提交，等待管理员审核')
    dialogVisible.value = false
    timelineRef.value?.refresh()
  } catch (e) {
    // 冲突、时间不合法等错误由拦截器统一提示
  } finally {
    submitting.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="rooms-page">
    <BookingTimeline ref="timelineRef" />

    <div class="panel">
      <h2 class="page-title">会议室预定</h2>
      <div class="toolbar">
      <el-input v-model="query.roomName" placeholder="会议室名称（精确）" clearable style="width: 180px" @keyup.enter="handleSearch" />
      <el-input v-model="query.location" placeholder="位置（精确）" clearable style="width: 160px" @keyup.enter="handleSearch" />
      <el-input v-model="query.equipment" placeholder="设备，逗号分隔，如 投影仪,麦克风" clearable style="width: 260px" @keyup.enter="handleSearch" />
      <el-input v-model="query.minCapacity" placeholder="至少容纳人数" clearable style="width: 140px" @keyup.enter="handleSearch" />
      <el-input v-model="query.capacity" placeholder="精确容纳人数" clearable style="width: 140px" @keyup.enter="handleSearch" />
      <el-button type="primary" @click="handleSearch">查询</el-button>
      <el-button @click="handleReset">重置</el-button>
    </div>

    <el-table v-loading="loading" :data="list" stripe>
      <el-table-column prop="roomName" label="会议室" min-width="140">
        <template #default="{ row }">{{ row.roomName || '-' }}</template>
      </el-table-column>
      <el-table-column prop="capacity" label="容纳人数" width="100">
        <template #default="{ row }">{{ row.capacity ?? '-' }}</template>
      </el-table-column>
      <el-table-column prop="location" label="位置" min-width="120">
        <template #default="{ row }">{{ row.location || '-' }}</template>
      </el-table-column>
      <el-table-column prop="equipment" label="设备" min-width="160">
        <template #default="{ row }">{{ row.equipment || '-' }}</template>
      </el-table-column>
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="roomStatus(row.status).type">{{ roomStatus(row.status).text }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="120">
        <template #default="{ row }">{{ row.remark || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <el-button
            type="primary"
            size="small"
            :disabled="row.status !== 1"
            @click="openBooking(row)"
          >{{ row.status === 1 ? '预定' : '已停用' }}</el-button>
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

    <el-dialog
      v-model="dialogVisible"
      :title="currentRoom ? `预定：${currentRoom.roomName || '未命名会议室'}` : '预定会议室'"
      width="460px"
    >
      <el-form ref="bookingFormRef" :model="bookingForm" :rules="bookingRules" label-width="90px">
        <el-form-item label="开始时间" prop="startTime">
          <el-date-picker
            v-model="bookingForm.startTime"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            format="YYYY-MM-DD HH:mm:ss"
            placeholder="选择开始时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker
            v-model="bookingForm.endTime"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            format="YYYY-MM-DD HH:mm:ss"
            placeholder="选择结束时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="会议用途" prop="purpose">
          <el-input v-model="bookingForm.purpose" placeholder="选填" />
        </el-form-item>
        <el-form-item label="参会人数" prop="participantNum">
          <el-input v-model="bookingForm.participantNum" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitBooking">提交申请</el-button>
      </template>
      </el-dialog>
    </div>
  </div>
</template>

<style scoped>
.rooms-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>
