<script setup>
import { onMounted, ref } from 'vue'
import { noticeApi } from '../api'

const notices = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(5)
const loading = ref(false)

async function load() {
  loading.value = true
  try {
    const res = await noticeApi.list({ page: page.value, size: size.value })
    notices.value = res.data.list
    total.value = res.data.total
  } finally {
    loading.value = false
  }
}

function handlePageChange(p) {
  page.value = p
  load()
}

onMounted(load)
</script>

<template>
  <div>
    <div class="welcome">
      <h1>会议室预定系统</h1>
      <p>查看最新公告，登录后即可筛选会议室并提交预定申请。</p>
    </div>

    <div v-loading="loading">
      <h2 class="page-title">系统公告</h2>
      <el-empty v-if="!notices.length && !loading" description="暂无公告" />
      <el-card v-for="n in notices" :key="n.id" class="notice-card" shadow="hover">
        <template #header>
          <div class="notice-head">
            <span class="notice-title">{{ n.title }}</span>
            <span class="muted">{{ n.publisherName }} 发布于 {{ n.publishTime }}</span>
          </div>
        </template>
        <div class="notice-content">{{ n.content }}</div>
      </el-card>
      <div class="pagination-bar" v-if="total > size">
        <el-pagination
          layout="prev, pager, next"
          :total="total"
          :page-size="size"
          :current-page="page"
          @current-change="handlePageChange"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.welcome {
  background: linear-gradient(120deg, #409eff, #6c8cff);
  color: #fff;
  border-radius: 10px;
  padding: 28px 32px;
  margin-bottom: 24px;
}
.welcome h1 {
  margin: 0 0 8px;
  font-size: 26px;
}
.welcome p {
  margin: 0;
  opacity: 0.9;
  font-size: 14px;
}
.notice-card {
  margin-bottom: 16px;
}
.notice-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.notice-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.notice-content {
  white-space: pre-wrap;
  line-height: 1.8;
  color: #606266;
  font-size: 14px;
}
</style>
