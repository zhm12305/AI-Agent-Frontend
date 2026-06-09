<template>
  <div class="page-container">
    <section class="hero-banner glass-card ticket-hero">
      <div class="ticket-hero-copy">
        <el-button :icon="ArrowLeft" text @click="$router.push('/tickets')" />
        <div>
          <h2>{{ ticket?.ticket_number }} - {{ ticket?.title }}</h2>
          <p class="page-subtitle">工单详情与 SLA 处理台，支持状态流转、字段提取、评论协作和关联会话追踪。</p>
        </div>
      </div>
      <div class="hero-chip-row">
        <div class="hero-chip">
          <span>当前状态</span>
          <strong>{{ statusLabel(ticket?.status) }}</strong>
        </div>
        <div class="hero-chip">
          <span>优先级</span>
          <strong>{{ priorityLabel(ticket?.priority) }}</strong>
        </div>
        <div class="hero-chip">
          <span>SLA</span>
          <strong>{{ slaLabel(ticket?.sla_status) }}</strong>
        </div>
      </div>
    </section>

    <el-row :gutter="16">
      <el-col :span="16">
        <!-- Ticket Info -->
        <el-card class="panel-surface ticket-panel">
          <el-descriptions :column="3" size="small" border>
            <el-descriptions-item label="状态">
              <el-select v-model="editStatus" size="small" @change="updateField('status', editStatus)">
                <el-option label="待处理" value="open" /><el-option label="处理中" value="in_progress" />
                <el-option label="等待" value="pending" /><el-option label="已解决" value="resolved" />
                <el-option label="已关闭" value="closed" />
              </el-select>
            </el-descriptions-item>
            <el-descriptions-item label="优先级">
              <el-select v-model="editPriority" size="small" @change="updateField('priority', editPriority)">
                <el-option label="低" value="low" /><el-option label="中" value="medium" />
                <el-option label="高" value="high" /><el-option label="紧急" value="urgent" />
              </el-select>
            </el-descriptions-item>
            <el-descriptions-item label="分类">{{ catLabel(ticket?.category) }}</el-descriptions-item>
            <el-descriptions-item label="创建者">{{ ticket?.created_by === 'ai' ? 'AI 自动创建' : '人工创建' }}</el-descriptions-item>
            <el-descriptions-item label="联系人">{{ ticket?.contact_name || '-' }}</el-descriptions-item>
            <el-descriptions-item label="联系邮箱">{{ ticket?.contact_email || '-' }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ formatTime(ticket?.created_at) }}</el-descriptions-item>
            <el-descriptions-item label="首次响应">{{ formatTime(ticket?.first_response_at) || '-' }}</el-descriptions-item>
            <el-descriptions-item label="解决时间">{{ formatTime(ticket?.resolved_at) || '-' }}</el-descriptions-item>
          </el-descriptions>
          <div v-if="ticket?.description" class="ticket-description">
            {{ ticket.description }}
          </div>
        </el-card>

        <el-card class="panel-surface ticket-panel">
          <template #header>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span>SLA 追踪</span>
              <el-tag :type="slaTagType(ticket?.sla_status)" size="small">{{ slaLabel(ticket?.sla_status) }}</el-tag>
            </div>
          </template>
          <el-row :gutter="12">
            <el-col :span="12">
              <div class="sla-metric-card">
                <div class="sla-metric-label">解决时限</div>
                <div class="sla-metric-value">{{ formatTime(ticket?.sla_deadline) || '-' }}</div>
                <div class="sla-metric-sub">
                  {{ remainingText(ticket?.sla_remaining_minutes, ticket?.sla_status) }}
                </div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="sla-metric-card">
                <div class="sla-metric-label">首响时限</div>
                <div class="sla-metric-value">{{ formatTime(ticket?.response_sla_deadline) || '-' }}</div>
                <div class="sla-metric-sub">
                  {{ remainingText(ticket?.first_response_remaining_minutes, ticket?.first_response_sla_status) }}
                </div>
              </div>
            </el-col>
          </el-row>
          <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
            <el-tag size="small" :type="slaTagType(ticket?.first_response_sla_status)">首响 {{ slaLabel(ticket?.first_response_sla_status) }}</el-tag>
            <el-tag v-if="ticket?.sla_policy_name" size="small" type="info">{{ ticket.sla_policy_name }}</el-tag>
          </div>
        </el-card>

        <!-- Extracted Fields -->
        <el-card v-if="ticket?.extracted_fields" class="panel-surface ticket-panel">
          <template #header>
            <span>结构化字段（AI 提取）</span>
          </template>
          <el-descriptions :column="2" size="small" border>
            <el-descriptions-item v-for="(val, key) in parseFields(ticket.extracted_fields)" :key="key" :label="key">
              {{ val || '-' }}
            </el-descriptions-item>
          </el-descriptions>
        </el-card>

        <!-- Comments -->
        <el-card class="panel-surface">
          <template #header>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span>工单记录</span>
              <el-button v-if="ticket?.conversation_id" size="small" @click="extractFields" :loading="extracting">AI提取字段</el-button>
            </div>
          </template>
          <div v-for="comment in comments" :key="comment.id" class="ticket-comment">
            <div class="ticket-comment-head">
              <span class="ticket-comment-author">{{ comment.author_name || '系统' }}
                <el-tag v-if="comment.is_internal" type="warning" size="small" style="margin-left:4px">内部备注</el-tag>
              </span>
              <span class="ticket-comment-time">{{ formatTime(comment.created_at) }}</span>
            </div>
            <div class="ticket-comment-body">{{ comment.content }}</div>
          </div>
          <el-empty v-if="comments.length === 0" description="暂无记录" :image-size="60" />

          <!-- Add Comment -->
          <div class="ticket-comment-editor">
            <el-input v-model="newComment" type="textarea" rows="2" placeholder="添加备注..." style="flex:1" />
            <div class="ticket-comment-actions">
              <el-button type="primary" size="small" @click="addComment(false)" :loading="commenting">公开回复</el-button>
              <el-button size="small" @click="addComment(true)" :loading="commenting">内部备注</el-button>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- Sidebar -->
      <el-col :span="8">
        <el-card v-if="ticket?.conversation_id" class="panel-surface">
          <template #header><span>关联会话</span></template>
          <el-button type="primary" text @click="$router.push(`/conversations/${ticket.conversation_id}`)">
            查看会话详情
          </el-button>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ticketApi } from '@/api/modules'
import { ElMessage } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import dayjs from 'dayjs'

const route = useRoute()
const ticketId = route.params.id
const ticket = ref(null)
const comments = ref([])
const newComment = ref('')
const commenting = ref(false)
const extracting = ref(false)
const editStatus = ref('')
const editPriority = ref('')

const catLabel = (c) => ({ general:'通用', technical:'技术', billing:'账单', complaint:'投诉', feature_request:'功能需求' }[c] || c)
const statusLabel = (s) => ({ open:'待处理', in_progress:'处理中', pending:'等待中', resolved:'已解决', closed:'已关闭' }[s] || s || '-')
const priorityLabel = (p) => ({ low:'低', medium:'中', high:'高', urgent:'紧急' }[p] || p || '-')
const formatTime = (t) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : ''
const slaTagType = (s) => ({ on_track:'success', warning:'warning', breached:'danger', met:'success', not_configured:'info' }[s] || 'info')
const slaLabel = (s) => ({ on_track:'正常', warning:'预警', breached:'已超时', met:'已达标', not_configured:'未配置' }[s] || s || '-')
function parseFields(s) { try { return JSON.parse(s) } catch { return {} } }

function remainingText(minutes, status) {
  if (minutes == null) return '未配置 SLA'
  if (status === 'met') return '已在 SLA 内完成'
  if (minutes < 0) return `已超时 ${Math.abs(minutes)} 分钟`
  if (minutes >= 1440) return `剩余 ${Math.floor(minutes / 1440)} 天`
  if (minutes >= 60) return `剩余 ${Math.floor(minutes / 60)} 小时`
  return `剩余 ${minutes} 分钟`
}

async function loadTicket() {
  try {
    const data = await ticketApi.get(ticketId)
    ticket.value = data
    comments.value = data.comments || []
    editStatus.value = data.status
    editPriority.value = data.priority
  } catch { /* handled */ }
}

async function updateField(field, value) {
  try {
    await ticketApi.update(ticketId, { [field]: value })
    ElMessage.success('已更新')
  } catch { /* handled */ }
}

async function addComment(isInternal) {
  if (!newComment.value.trim()) return
  commenting.value = true
  try {
    await ticketApi.addComment(ticketId, { content: newComment.value, is_internal: isInternal })
    newComment.value = ''
    await loadTicket()
  } catch { /* handled */ }
  commenting.value = false
}

async function extractFields() {
  extracting.value = true
  try {
    await ticketApi.extractFields(ticketId)
    ElMessage.success('字段提取完成')
    await loadTicket()
  } catch { /* handled */ }
  extracting.value = false
}

onMounted(loadTicket)
</script>

<style scoped>
.ticket-hero {
  margin-bottom: 18px;
}

.ticket-hero-copy {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ticket-panel {
  margin-bottom: 16px;
}

.ticket-description {
  margin-top: 12px;
  padding: 14px 16px;
  background: rgba(8, 16, 36, 0.72);
  border-radius: 12px;
  border: 1px solid rgba(126, 161, 255, 0.1);
  font-size: 14px;
  line-height: 1.7;
  color: var(--text-secondary);
}

.sla-metric-card {
  padding: 14px;
  border-radius: 14px;
  background: linear-gradient(145deg, rgba(10, 26, 54, 0.84), rgba(13, 37, 76, 0.76));
  border: 1px solid rgba(126, 161, 255, 0.14);
}

.sla-metric-label {
  font-size: 13px;
  color: var(--text-muted);
}

.sla-metric-value {
  margin-top: 8px;
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
}

.sla-metric-sub {
  margin-top: 6px;
  font-size: 13px;
  color: var(--text-secondary);
}

.ticket-comment {
  margin-bottom: 16px;
  padding: 12px 0 14px;
  border-bottom: 1px solid rgba(126, 161, 255, 0.1);
}

.ticket-comment-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.ticket-comment-author {
  font-weight: 600;
  font-size: 13px;
  color: var(--text-primary);
}

.ticket-comment-time {
  font-size: 12px;
  color: var(--text-muted);
}

.ticket-comment-body {
  font-size: 14px;
  line-height: 1.7;
  color: var(--text-secondary);
}

.ticket-comment-editor {
  margin-top: 16px;
  display: flex;
  gap: 8px;
  align-items: flex-start;
}

.ticket-comment-actions {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
</style>
