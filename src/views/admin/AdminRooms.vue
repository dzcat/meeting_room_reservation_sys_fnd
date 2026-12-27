<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { roomApi } from '../../api'
import { roomStatus } from '../../utils/status'

const list = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const loading = ref(false)
const query = reactive({ roomName: '', status: '' })

const dialogVisible = ref(false)
const saving = ref(false)
const formRef = ref()
const form = reactive({
  id: null,
  roomName: '',
  capacity: '',
  location: '',
  equipment: '',
  status: 1,
  remark: '',
})
const rules = {
  roomName: [{ max: 100, message: '会议室名称不能超过100位', trigger: 'blur' }],
  location: [{ max: 100, message: '所在位置不能超过100位', trigger: 'blur' }],
  equipment: [{ max: 255, message: '可用设备不能超过255位', trigger: 'blur' }],
  remark: [{ max: 500, message: '备注不能超过500位', trigger: 'blur' }],
}

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, size: size.value }
    if (query.roomName) params.roomName = query.roomName
    if (query.status !== '') params.status = query.status
    const res = await roomApi.list(params)
    list.value = res.data.list
    total.value = res.data.total
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  load()
}

function handleReset() {
  query.roomName = ''
  query.status = ''
  handleSearch()
}

function handlePageChange(p) {
  page.value = p
  load()
}

function openCreate() {
  Object.assign(form, {
    id: null,
    roomName: '',
    capacity: '',
    location: '',
    equipment: '',
    status: 1,
    remark: '',
  })
  dialogVisible.value = true
}

function openEdit(row) {
  Object.assign(form, {
    id: row.id,
    roomName: row.roomName ?? '',
    capacity: row.capacity ?? '',
    location: row.location ?? '',
    equipment: row.equipment ?? '',
    status: row.status ?? 1,
    remark: row.remark ?? '',
  })
  dialogVisible.value = true
}

async function handleSave() {
  try {
    await formRef.value.validate()
  } catch (e) {
    return
  }
  if (form.capacity !== '' && !Number.isInteger(Number(form.capacity))) {
    ElMessage.warning('容纳人数请输入整数')
    return
  }
  saving.value = true
  try {
    // 后端是全量覆盖，没填的字段传 null
    const data = {
      roomName: form.roomName || null,
      capacity: form.capacity === '' ? null : Number(form.capacity),
      location: form.location || null,
      equipment: form.equipment || null,
      status: form.status,
      remark: form.remark || null,
    }
    if (form.id !== null) {
      data.id = form.id
    }
    await roomApi.save(data)
    ElMessage.success(form.id === null ? '会议室已新增' : '会议室已保存')
    dialogVisible.value = false
    load()
  } catch (e) {
    // 错误提示由拦截器统一处理
  } finally {
    saving.value = false
  }
}

async function toggleStatus(row) {
  const next = row.status === 1 ? 0 : 1
  const label = next === 1 ? '启用' : '停用'
  try {
    await ElMessageBox.confirm(`确定要${label}会议室「${row.roomName || '未命名'}」吗？`, '提示', { type: 'warning' })
  } catch (e) {
    return
  }
  try {
    await roomApi.save({
      id: row.id,
      roomName: row.roomName,
      capacity: row.capacity,
      location: row.location,
      equipment: row.equipment,
      status: next,
      remark: row.remark,
    })
    ElMessage.success(`已${label}`)
    load()
  } catch (e) {
    // 错误提示由拦截器统一处理
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `确定要删除会议室「${row.roomName || '未命名'}」吗？删除后不可恢复。`,
      '删除会议室',
      { type: 'warning' }
    )
  } catch (e) {
    return
  }
  try {
    await roomApi.remove(row.id)
    ElMessage.success('会议室已删除')
    load()
  } catch (e) {
    // 错误提示由拦截器统一处理
  }
}

onMounted(load)
</script>

<template>
  <div class="panel">
    <h2 class="page-title">会议室管理</h2>
    <div class="toolbar">
      <el-input v-model="query.roomName" placeholder="会议室名称（精确）" clearable style="width: 200px" @keyup.enter="handleSearch" />
      <el-select v-model="query.status" placeholder="全部状态" style="width: 130px">
        <el-option label="全部状态" value="" />
        <el-option label="启用" :value="1" />
        <el-option label="停用" :value="0" />
      </el-select>
      <el-button type="primary" @click="handleSearch">查询</el-button>
      <el-button @click="handleReset">重置</el-button>
      <div style="flex: 1"></div>
      <el-button type="success" @click="openCreate">新增会议室</el-button>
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
      <el-table-column label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openEdit(row)">编辑</el-button>
          <el-button type="warning" link @click="toggleStatus(row)">{{ row.status === 1 ? '停用' : '启用' }}</el-button>
          <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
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

    <el-dialog v-model="dialogVisible" :title="form.id === null ? '新增会议室' : '编辑会议室'" width="500px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="名称" prop="roomName">
          <el-input v-model="form.roomName" placeholder="选填" />
        </el-form-item>
        <el-form-item label="容纳人数" prop="capacity">
          <el-input v-model="form.capacity" placeholder="选填，整数" />
        </el-form-item>
        <el-form-item label="位置" prop="location">
          <el-input v-model="form.location" placeholder="选填" />
        </el-form-item>
        <el-form-item label="设备" prop="equipment">
          <el-input v-model="form.equipment" placeholder="选填，逗号分隔，如 投影仪,麦克风" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="启用" :value="1" />
            <el-option label="停用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>
