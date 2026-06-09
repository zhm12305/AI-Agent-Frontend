<template>
  <div class="page-container">
    <div class="hero-banner">
      <div>
        <h2>会话管理</h2>
        <p class="page-subtitle">统一查看进行中、待人工和已关闭的多渠道会话，把真正需要人工介入的对话优先拉出来。</p>
        <div class="hero-chip-row">
          <div class="hero-chip">当前筛选：{{ queueLabel(activeQueue) }}</div>
          <div class="hero-chip">当前页会话：{{ conversations.length }}</div>
          <div class="hero-chip">总量：{{ total }}</div>
          <div class="hero-chip">已勾选：{{ selectedConversationIds.length }}</div>
        </div>
      </div>
      <div class="toolbar-group" style="align-items: stretch; flex-direction: column;">
        <div style="display:flex;justify-content:flex-end">
          <el-button
            type="warning"
            plain
            :disabled="selectedConversationIds.length === 0"
            :loading="batchClosing"
            @click="handleBatchClose"
          >
            批量关闭会话
          </el-button>
        </div>
        <el-radio-group v-model="activeQueue" @change="handleQueueChange" class="segment-switch">
          <el-radio-button label="all">全部</el-radio-button>
          <el-radio-button label="active">进行中</el-radio-button>
          <el-radio-button label="waiting_human">待人工</el-radio-button>
          <el-radio-button label="drafts">待审批</el-radio-button>
          <el-radio-button label="mine">我的处理</el-radio-button>
          <el-radio-button label="closed">已关闭</el-radio-button>
        </el-radio-group>
        <el-input
          v-model="keyword"
          placeholder="搜索访客、邮箱、摘要"
          clearable
          style="width: 260px"
          @keyup.enter="loadConversations"
          @clear="loadConversations"
        />
      </div>
    </div>
    <el-card class="panel-surface">
      <el-table class="dashboard-table" :data="conversations" v-loading="loading" @row-click="goDetail" @selection-change="handleSelectionChange" style="cursor:pointer">
        <el-table-column type="selection" width="50" @click.stop />
        <el-table-column prop="visitor_name" label="访客" width="140">
          <template #default="{ row }">{{ row.visitor_name || '匿名访客' }}</template>
        </el-table-column>
        <el-table-column prop="visitor_email" label="邮箱" width="200" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="channel" label="渠道" width="80">
          <template #default="{ row }">
            <el-tag type="info" size="small">{{ row.channel }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="ai_resolved" label="AI解决" width="80">
          <template #default="{ row }">
            <el-icon v-if="row.ai_resolved" color="#10b981"><CircleCheck /></el-icon>
            <el-icon v-else color="#d1d5db"><CircleClose /></el-icon>
          </template>
        </el-table-column>
        <el-table-column prop="message_count" label="消息数" width="80" />
        <el-table-column prop="created_at" label="创建时间" width="160">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column prop="updated_at" label="最后活跃" width="160">
          <template #default="{ row }">{{ formatTime(row.updated_at) }}</template>
        </el-table-column>
      </el-table>
      <div style="margin-top:16px;display:flex;justify-content:flex-end">
        <el-pagination v-model:current-page="page" :page-size="20" :total="total" layout="total, prev, pager, next" @current-change="loadConversations" />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { chatApi } from '@/api/modules'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'

const router = useRouter()
const loading = ref(false)
const conversations = ref([])
const total = ref(0)
const page = ref(1)
const statusFilter = ref('')
const activeQueue = ref('all')
const keyword = ref('')
const selectedConversationIds = ref([])
const batchClosing = ref(false)

const statusType = (s) => ({ active: 'primary', waiting_human: 'warning', closed: 'info' }[s] || 'info')
const statusLabel = (s) => ({ all: '全部', active: '进行中', waiting_human: '待人工', transferred: '已转接', closed: '已关闭' }[s] || s)
const queueLabel = (q) => ({ all: '全部会话', active: '进行中', waiting_human: '待人工', drafts: '待审批草稿', mine: '我的处理', closed: '已关闭' }[q] || q)
const formatTime = (t) => t ? dayjs(t).format('MM-DD HH:mm') : ''

async function loadConversations() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      page_size: 20,
      status: statusFilter.value || undefined,
      has_draft: activeQueue.value === 'drafts' || undefined,
      assigned_to_me: activeQueue.value === 'mine' || undefined,
      keyword: keyword.value || undefined,
    }
    const res = await chatApi.listConversations(params)
    conversations.value = res.items || []
    total.value = res.total || 0
  } catch { /* handled */ }
  loading.value = false
}

function handleQueueChange(value) {
  page.value = 1
  if (value === 'drafts') {
    statusFilter.value = 'waiting_human'
  } else if (value === 'mine') {
    statusFilter.value = 'active'
  } else if (value === 'all') {
    statusFilter.value = ''
  } else {
    statusFilter.value = value
  }
  loadConversations()
}

function goDetail(row) {
  router.push(`/conversations/${row.id}`)
}

function handleSelectionChange(rows) {
  selectedConversationIds.value = rows.map((row) => row.id)
}

async function handleBatchClose() {
  if (!selectedConversationIds.value.length) return
  await ElMessageBox.confirm(`确定关闭选中的 ${selectedConversationIds.value.length} 个会话吗？`, '批量关闭会话', {
    type: 'warning',
  })
  batchClosing.value = true
  try {
    const result = await chatApi.batchClose({ conversation_ids: selectedConversationIds.value })
    ElMessage.success(`批量关闭完成：处理 ${result.processed_count}，跳过 ${result.skipped_count}`)
    selectedConversationIds.value = []
    await loadConversations()
  } finally {
    batchClosing.value = false
  }
}

onMounted(loadConversations)
</script>
