<template>
  <div class="page-container">
    <div class="hero-banner">
      <div>
        <h2>审批待办</h2>
        <p class="page-subtitle">集中处理 AI 生成的待审批草稿，减少在会话详情页来回切换的成本。</p>
        <div class="hero-chip-row">
          <div class="hero-chip">待审批数量 {{ items.length }}</div>
          <div class="hero-chip">筛选 {{ assignedToMe ? '仅我的会话' : '全部会话' }}</div>
        </div>
      </div>
      <div class="toolbar-group">
        <el-switch v-model="assignedToMe" active-text="仅我的会话" @change="loadItems" />
        <el-input
          v-model="keyword"
          placeholder="搜索访客、邮箱、摘要"
          clearable
          style="width: 240px"
          @keyup.enter="loadItems"
          @clear="loadItems"
        />
      </div>
    </div>

    <div class="queue-grid" v-loading="loading">
      <el-card v-for="item in items" :key="item.run_id" class="panel-surface approval-card">
        <div class="approval-card-header">
          <div>
            <div class="approval-title">{{ item.visitor_name || '匿名访客' }}</div>
            <div class="approval-subtitle">{{ item.visitor_email || '无邮箱' }}</div>
          </div>
          <div class="approval-tags">
            <el-tag type="warning" size="small">{{ item.priority || 'unknown' }}</el-tag>
            <el-tag size="small">{{ item.intent || 'other' }}</el-tag>
          </div>
        </div>

        <div class="approval-meta">
          <span>会话状态：{{ item.conversation_status }}</span>
          <span>运行状态：{{ item.status }}</span>
          <span>开始时间：{{ formatTime(item.started_at) }}</span>
        </div>

        <div class="approval-block">
          <div class="approval-block-title">用户摘要</div>
          <div class="approval-block-body">{{ item.message_excerpt || '-' }}</div>
        </div>

        <div class="approval-block">
          <div class="approval-block-title">待审批草稿</div>
          <div class="approval-block-body draft-preview">{{ item.draft_preview || '暂无草稿内容' }}</div>
        </div>

        <div class="approval-block">
          <div class="approval-block-title">等待原因</div>
          <div class="approval-block-body">{{ item.waiting_reason || '-' }}</div>
        </div>

        <div class="approval-actions">
          <el-button size="small" @click="openConversation(item.conversation_id)">查看会话</el-button>
          <el-button size="small" type="warning" plain @click="handleApprove(item)">审批发送</el-button>
          <el-button size="small" type="danger" plain @click="handleReject(item)">取消草稿</el-button>
        </div>
      </el-card>

      <el-empty v-if="!loading && !items.length" description="暂无待审批草稿" :image-size="72" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { agentRunApi } from '@/api/modules'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'

const router = useRouter()
const loading = ref(false)
const items = ref([])
const assignedToMe = ref(false)
const keyword = ref('')

const formatTime = (value) => value ? dayjs(value).format('MM-DD HH:mm:ss') : '-'

async function loadItems() {
  loading.value = true
  try {
    items.value = await agentRunApi.listPendingApprovals({
      assigned_to_me: assignedToMe.value || undefined,
      keyword: keyword.value || undefined,
      limit: 50,
    })
  } finally {
    loading.value = false
  }
}

function openConversation(conversationId) {
  router.push(`/conversations/${conversationId}`)
}

async function handleApprove(item) {
  const { value, action } = await ElMessageBox.prompt('可在发送前编辑草稿内容', '审批发送', {
    confirmButtonText: '审批发送',
    cancelButtonText: '取消',
    inputType: 'textarea',
    inputValue: item.draft_preview || '',
  }).catch(() => ({ action: 'cancel', value: null }))
  if (action !== 'confirm') return
  await agentRunApi.resume(item.run_id, {
    action: 'send_draft',
    edited_content: value || undefined,
  })
  ElMessage.success('草稿已审批发送')
  await loadItems()
}

async function handleReject(item) {
  await ElMessageBox.confirm('确定取消这条待审批草稿吗？', '取消草稿', { type: 'warning' })
  await agentRunApi.cancel(item.run_id, { reason: '审批待办箱中人工取消草稿' })
  ElMessage.success('草稿已取消')
  await loadItems()
}

onMounted(loadItems)
</script>

<style scoped>
.queue-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 18px;
}

.approval-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.approval-card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.approval-title {
  font-size: 17px;
  font-weight: 700;
  color: #f3f8ff;
}

.approval-subtitle {
  margin-top: 4px;
  color: #8aa3bd;
  font-size: 12px;
}

.approval-tags {
  display: flex;
  gap: 8px;
}

.approval-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  color: #8fa9c4;
  font-size: 12px;
}

.approval-block {
  border: 1px solid rgba(148, 163, 184, 0.12);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 16px;
  padding: 14px;
}

.approval-block-title {
  font-size: 12px;
  color: #8fb2d0;
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.approval-block-body {
  color: #e3eefc;
  line-height: 1.7;
  white-space: pre-wrap;
}

.draft-preview {
  max-height: 180px;
  overflow: auto;
}

.approval-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}
</style>
