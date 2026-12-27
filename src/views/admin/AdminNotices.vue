<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { noticeApi } from '../../api'
import { noticeStatus } from '../../utils/status'

const list = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const loading = ref(false)
const query = reactive({ status: '' })

const dialogVisible = ref(false)
const saving = ref(false)
const formRef = ref()
const form = reactive({
  id: null,
  title: '',
  content: '',
  status: 1,
})
const rules = {
  title: [
    { required: true, message: '请输入公告标题', trigger: 'blur' },
    { max: 100, message: '公告标题不能超过100位', trigger: 'blur' },
  ],
  content: [{ required: true, message: '请输入公告内容', trigger: 'blur' }],
}

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, size: size.value }
    if (query.status !== '') params.status = query.status
    const res = await noticeApi.adminList(params)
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

function handlePageChange(p) {
  page.value = p
  load()
}

function openCreate() {
  Object.assign(form, { id: null, title: '', content: '', status: 1 })
  dialogVisible.value = true
}

function openEdit(row) {
  Object.assign(form, {
    id: row.id,
    title: row.title,
    content: row.content,
    status: row.status ?? 1,
  })
  dialogVisible.value = true
}

async function handleSave() {
  try {
    await formRef.value.validate()
  } catch (e) {
    return
  }
  saving.value = true
  try {
    const data = {
      title: form.title,
      content: form.content,
      status: form.status,
    }
    if (form.id !== null) {
      data.id = form.id
    }
    await noticeApi.save(data)
    ElMessage.success(form.id === null ? '公告已发布' : '公告已保存')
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
  const label = next === 1 ? '发布' : '下架'
  try {
    await ElMessageBox.confirm(`确定要${label}公告「${row.title}」吗？`, '提示', { type: 'warning' })
  } catch (e) {
    return
  }
  try {
    await noticeApi.save({
      id: row.id,
      title: row.title,
      content: row.content,
      status: next,
    })
    ElMessage.success(`已${label}`)
    load()
  } catch (e) {
    // 错误提示由拦截器统一处理
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定要删除公告「${row.title}」吗？删除后不可恢复。`, '删除公告', { type: 'warning' })
  } catch (e) {
    return
  }
  try {
    await noticeApi.remove(row.id)
    ElMessage.success('公告已删除')
    load()
  } catch (e) {
    // 错误提示由拦截器统一处理
  }
}

onMounted(load)
</script>

<template>
  <div class="panel">
    <h2 class="page-title">公告管理</h2>
    <div class="toolbar">
      <el-select v-model="query.status" placeholder="全部状态" style="width: 130px">
        <el-option label="全部状态" value="" />
        <el-option label="已发布" :value="1" />
        <el-option label="已下架" :value="0" />
      </el-select>
      <el-button type="primary" @click="handleSearch">查询</el-button>
      <div style="flex: 1"></div>
      <el-button type="success" @click="openCreate">新增公告</el-button>
    </div>

    <el-table v-loading="loading" :data="list" stripe>
      <el-table-column prop="title" label="标题" min-width="180" />
      <el-table-column prop="publisherName" label="发布人" width="120">
        <template #default="{ row }">{{ row.publisherName || '-' }}</template>
      </el-table-column>
      <el-table-column prop="publishTime" label="发布时间" width="170" />
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="noticeStatus(row.status).type">{{ noticeStatus(row.status).text }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="updateTime" label="更新时间" width="170" />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openEdit(row)">编辑</el-button>
          <el-button type="warning" link @click="toggleStatus(row)">{{ row.status === 1 ? '下架' : '发布' }}</el-button>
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

    <el-dialog v-model="dialogVisible" :title="form.id === null ? '新增公告' : '编辑公告'" width="560px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入公告标题" />
        </el-form-item>
        <el-form-item label="内容" prop="content">
          <el-input v-model="form.content" type="textarea" :rows="6" placeholder="请输入公告内容" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="form.status" style="width: 160px">
            <el-option label="发布" :value="1" />
            <el-option label="下架" :value="0" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>
