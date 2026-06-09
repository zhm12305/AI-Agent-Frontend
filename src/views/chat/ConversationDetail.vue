<template>
  <div class="page-container conversation-detail">
    <!-- Chat Panel -->
    <el-card class="detail-shell detail-chat-card">
      <template #header>
        <div class="detail-header">
          <div class="detail-header-main">
            <el-button :icon="ArrowLeft" text @click="$router.push('/conversations')" />
            <div class="detail-copy">
              <span class="detail-title">{{ conv?.visitor_name || '匿名访客' }}</span>
              <span class="detail-subtitle">Conversation Intelligence Panel</span>
            </div>
            <el-tag :type="statusType(conv?.status)" size="small">{{ statusLabel(conv?.status) }}</el-tag>
          </div>
          <div class="detail-header-actions">
            <el-button v-if="conv?.status !== 'closed'" size="small" @click="handleTransfer" :icon="Switch">转人工</el-button>
            <el-button v-if="conv?.status !== 'closed'" size="small" type="danger" @click="handleClose" :icon="CircleClose">关闭</el-button>
          </div>
        </div>
      </template>

      <!-- Messages -->
      <div class="chat-messages" ref="msgContainer">
        <div v-for="msg in messages" :key="msg.id" :class="['message-item', msg.role]">
          <div class="message-bubble">
            <div v-html="renderContent(msg.content)"></div>
            <div v-if="msg.sources && msg.role === 'assistant'" class="message-sources">
              <div><strong>知识来源:</strong></div>
              <div v-for="(src, i) in parseSources(msg.sources)" :key="i" class="source-item">
                {{ src.doc_name }} (匹配度: {{ (src.score * 100).toFixed(0) }}%)
              </div>
            </div>
            <div class="message-meta">
              <span>{{ formatTime(msg.created_at) }}</span>
              <span v-if="msg.role === 'assistant' && msg.confidence != null">置信度: {{ (msg.confidence * 100).toFixed(0) }}%</span>
              <span v-if="msg.kb_hit">
                <el-icon color="#10b981"><CircleCheck /></el-icon> 命中知识库
              </span>
              <span v-if="msg.is_draft">
                <el-tag type="warning" size="small">待审批</el-tag>
              </span>
            </div>
            <div v-if="msg.is_draft" class="message-draft-actions">
              <el-button size="small" type="warning" plain @click="approveDraft(msg)">审批并发送</el-button>
            </div>
            <!-- Feedback buttons -->
            <div v-if="msg.role === 'assistant' && !msg.is_draft" class="message-feedback">
              <el-button text size="small" @click="sendFeedback(msg.id, 'thumbs_up')">
                <el-icon><Top /></el-icon>
              </el-button>
              <el-button text size="small" @click="sendFeedback(msg.id, 'thumbs_down')">
                <el-icon><Bottom /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- Agent Reply Input -->
      <div v-if="conv?.status !== 'closed'" class="reply-bar">
        <el-input v-model="replyText" placeholder="输入人工回复..." @keyup.enter="handleReply" />
        <el-button type="primary" @click="handleReply" :loading="replying">发送</el-button>
      </div>
    </el-card>

    <!-- Info Panel -->
    <el-card class="detail-shell detail-side-card">
      <template #header><span>会话信息</span></template>
      <el-descriptions :column="1" size="small" border>
        <el-descriptions-item label="访客">{{ conv?.visitor_name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="邮箱">{{ conv?.visitor_email || '-' }}</el-descriptions-item>
        <el-descriptions-item label="渠道">{{ conv?.channel }}</el-descriptions-item>
        <el-descriptions-item label="消息数">{{ conv?.message_count }}</el-descriptions-item>
        <el-descriptions-item label="AI解决">{{ conv?.ai_resolved ? '是' : '否' }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ formatTime(conv?.created_at) }}</el-descriptions-item>
      </el-descriptions>

      <div style="margin-top:16px">
        <h4 style="margin-bottom:8px">关联工单</h4>
        <el-button size="small" type="primary" text @click="createTicketFromConv" :icon="Tickets">创建工单</el-button>
      </div>

      <div v-if="conv?.memory_summary" class="side-section">
        <h4 style="margin-bottom:8px">长期记忆</h4>
        <el-card shadow="never" class="memory-card">
          <div class="memory-summary-text">{{ conv.memory_summary.summary_text }}</div>
          <div v-if="conv.memory_summary.key_topics?.length" class="memory-tag-list">
            <el-tag v-for="topic in conv.memory_summary.key_topics" :key="topic" size="small" effect="plain">{{ topic }}</el-tag>
          </div>
          <div class="memory-meta-row">
            <span>最近意图：{{ conv.memory_summary.last_intent || '-' }}</span>
            <span>情绪：{{ conv.memory_summary.last_sentiment || '-' }}</span>
          </div>
          <div class="memory-meta-row">
            <span>关联工单：{{ conv.memory_summary.ticket_count || 0 }}</span>
            <span>最近状态：{{ conv.memory_summary.last_ticket_status || '-' }}</span>
          </div>
        </el-card>
      </div>

      <div v-if="conv?.customer_profile" class="side-section">
        <h4 style="margin-bottom:8px">用户画像</h4>
        <el-card shadow="never" class="memory-card">
          <div class="memory-summary-text">{{ conv.customer_profile.profile_summary }}</div>
          <div v-if="conv.customer_profile.tags?.length" class="memory-tag-list">
            <el-tag v-for="tag in conv.customer_profile.tags" :key="tag" size="small" type="info" effect="plain">{{ tag }}</el-tag>
          </div>
          <div class="memory-meta-row">
            <span>历史会话：{{ conv.customer_profile.total_conversations || 0 }}</span>
            <span>历史工单：{{ conv.customer_profile.total_tickets || 0 }}</span>
          </div>
          <div class="memory-meta-row">
            <span>未结工单：{{ conv.customer_profile.open_tickets || 0 }}</span>
            <span>最近渠道：{{ conv.customer_profile.last_channel || '-' }}</span>
          </div>
        </el-card>
      </div>

      <div v-if="conv?.history_summaries?.length" class="side-section">
        <h4 style="margin-bottom:8px">历史摘要</h4>
        <div v-for="item in conv.history_summaries" :key="item.conversation_id" class="memory-list-item">
          <div class="memory-list-title">
            <span>{{ item.channel }} / {{ item.status }}</span>
            <el-button text size="small" @click="router.push(`/conversations/${item.conversation_id}`)">查看</el-button>
          </div>
          <div class="memory-list-body">{{ item.summary_text }}</div>
          <div class="memory-list-meta">
            <span>意图：{{ item.last_intent || '-' }}</span>
            <span>情绪：{{ item.last_sentiment || '-' }}</span>
            <span>{{ formatTime(item.updated_at) }}</span>
          </div>
        </div>
      </div>

      <div v-if="conv?.related_tickets?.length" class="side-section">
        <h4 style="margin-bottom:8px">历史工单</h4>
        <div v-for="ticket in conv.related_tickets" :key="ticket.id" class="memory-list-item">
          <div class="memory-list-title">
            <span>{{ ticket.ticket_number }}</span>
            <el-button text size="small" @click="router.push(`/tickets/${ticket.id}`)">查看</el-button>
          </div>
          <div class="memory-list-body">{{ ticket.title }}</div>
          <div class="memory-list-meta">
            <span>状态：{{ ticket.status }}</span>
            <span>优先级：{{ ticket.priority }}</span>
            <span>{{ formatTime(ticket.updated_at) }}</span>
          </div>
        </div>
      </div>

      <div v-if="agentMeta" class="side-section">
        <h4 style="margin-bottom:8px">Agent 决策</h4>
        <el-descriptions :column="1" size="small" border>
          <el-descriptions-item label="编排框架">{{ agentFrameworks }}</el-descriptions-item>
          <el-descriptions-item label="节点路径">{{ agentPath }}</el-descriptions-item>
          <el-descriptions-item label="分诊意图">{{ agentMeta.triage?.intent || '-' }}</el-descriptions-item>
          <el-descriptions-item label="优先级">{{ agentMeta.triage?.priority || '-' }}</el-descriptions-item>
          <el-descriptions-item label="情绪">{{ agentMeta.triage?.sentiment || '-' }}</el-descriptions-item>
          <el-descriptions-item label="响应模式">{{ agentMeta.agent_response_mode || '-' }}</el-descriptions-item>
          <el-descriptions-item label="护栏模式">{{ agentGuardrailMode }}</el-descriptions-item>
          <el-descriptions-item label="护栏标记">{{ agentGuardrailFlags }}</el-descriptions-item>
          <el-descriptions-item label="监督结论">{{ agentMeta.supervisor?.reasoning || '-' }}</el-descriptions-item>
        </el-descriptions>
      </div>

      <div v-if="latestAgentRun" class="side-section">
        <h4 style="margin-bottom:8px">Agent 运行</h4>
        <el-descriptions :column="1" size="small" border>
          <el-descriptions-item label="运行状态">{{ latestAgentRun.status }}</el-descriptions-item>
          <el-descriptions-item label="当前节点">{{ latestAgentRun.current_node || '-' }}</el-descriptions-item>
          <el-descriptions-item label="父运行">{{ shortRunId(latestAgentRun.parent_run_id) }}</el-descriptions-item>
          <el-descriptions-item label="源运行">{{ shortRunId(latestAgentRun.origin_run_id) }}</el-descriptions-item>
          <el-descriptions-item label="替代为">{{ shortRunId(latestAgentRun.superseded_by_run_id) }}</el-descriptions-item>
          <el-descriptions-item label="Checkpoint">{{ latestAgentRun.latest_checkpoint_no || 0 }} / {{ latestAgentRun.checkpoint_count || 0 }}</el-descriptions-item>
          <el-descriptions-item label="等待原因">{{ latestAgentRun.waiting_reason || '-' }}</el-descriptions-item>
          <el-descriptions-item label="启动时间">{{ formatTime(latestAgentRun.started_at) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="结束时间">{{ formatTime(latestAgentRun.finished_at) || '-' }}</el-descriptions-item>
        </el-descriptions>
        <div class="agent-run-actions">
          <el-button
            v-if="canRerunAgentRun"
            size="small"
            type="success"
            plain
            @click="handleRerunAgentRun"
          >
            重新运行Agent
          </el-button>
          <el-button
            v-if="canSendDraftAgentRun"
            size="small"
            type="warning"
            plain
            @click="handleSendDraftAgentRun"
          >
            发送草稿并完成
          </el-button>
          <el-button
            v-if="canResumeAgentRun"
            size="small"
            type="primary"
            plain
            @click="handleResumeAgentRun"
          >
            恢复运行
          </el-button>
          <el-button
            v-if="canCancelAgentRun"
            size="small"
            type="danger"
            plain
            @click="handleCancelAgentRun"
          >
            取消运行
          </el-button>
        </div>
        <div style="margin-top:8px">
          <div style="font-size:13px;font-weight:600;margin-bottom:6px">运行血缘</div>
          <div v-if="lineageChain.length" class="lineage-timeline">
            <div v-for="item in lineageChain" :key="item.id" class="lineage-node">
              <div class="lineage-node-main">
                <span class="lineage-node-id">#{{ shortRunId(item.id) }}</span>
                <el-tag size="small" :type="item.id === latestAgentRun.id ? 'primary' : 'info'">{{ item.status }}</el-tag>
              </div>
              <div class="lineage-node-meta">
                <span>{{ item.current_node || '-' }}</span>
                <span>{{ formatTime(item.started_at) }}</span>
              </div>
            </div>
          </div>
          <el-empty v-else description="暂无血缘信息" :image-size="56" />
        </div>
        <div style="margin-top:8px">
          <div style="font-size:13px;font-weight:600;margin-bottom:6px">子运行</div>
          <div v-if="lineageChildren.length">
            <div v-for="item in lineageChildren" :key="item.id" class="agent-run-event">
              <div class="agent-run-event-title">#{{ shortRunId(item.id) }} ({{ item.status }})</div>
              <div class="agent-run-event-summary">{{ item.message_excerpt || '-' }}</div>
              <div class="agent-run-event-time">{{ formatTime(item.started_at) }}</div>
            </div>
          </div>
          <el-empty v-else description="暂无子运行" :image-size="56" />
        </div>
        <div style="margin-top:8px">
          <div style="font-size:13px;font-weight:600;margin-bottom:6px">同源运行总览</div>
          <div v-if="lineageFamily.length">
            <div v-for="item in lineageFamily.slice().reverse()" :key="item.id" class="lineage-family-row">
              <span>#{{ shortRunId(item.id) }}</span>
              <span>{{ item.status }}</span>
              <span>{{ formatTime(item.updated_at) }}</span>
            </div>
          </div>
          <el-empty v-else description="暂无同源运行" :image-size="56" />
        </div>
        <div style="margin-top:8px">
          <div style="font-size:13px;font-weight:600;margin-bottom:6px">Checkpoint 版本链</div>
          <div v-if="agentRunCheckpoints.length">
            <div v-for="checkpoint in agentRunCheckpoints.slice(0, 6)" :key="checkpoint.id" class="agent-run-event">
              <div class="agent-run-event-title">
                #{{ checkpoint.checkpoint_no }} / {{ checkpoint.status }}
                <span v-if="checkpoint.source_event_type">({{ checkpoint.source_event_type }})</span>
              </div>
              <div class="agent-run-event-summary">
                节点：{{ checkpoint.current_node || '-' }}；等待原因：{{ checkpoint.waiting_reason || '-' }}
              </div>
              <div class="agent-run-event-time">{{ formatTime(checkpoint.created_at) }}</div>
              <div class="message-draft-actions">
                <el-button
                  size="small"
                  type="primary"
                  plain
                  @click="handleRestoreCheckpoint(checkpoint)"
                >
                  恢复到此版本
                </el-button>
              </div>
            </div>
          </div>
          <el-empty v-else description="暂无 Checkpoint" :image-size="56" />
        </div>
        <div style="margin-top:8px">
          <div style="font-size:13px;font-weight:600;margin-bottom:6px">最近事件</div>
          <div v-if="agentRunEvents.length">
            <div v-for="event in agentRunEvents" :key="event.id" class="agent-run-event">
              <div class="agent-run-event-title">{{ event.event_type }} <span v-if="event.node_name">({{ event.node_name }})</span></div>
              <div class="agent-run-event-summary">{{ event.summary || '-' }}</div>
              <div class="agent-run-event-time">{{ formatTime(event.created_at) }}</div>
            </div>
          </div>
          <el-empty v-else description="暂无运行事件" :image-size="56" />
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { chatApi, feedbackApi, ticketApi, agentRunApi } from '@/api/modules'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft, Switch, CircleClose, CircleCheck, Top, Bottom, Tickets } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import { marked } from 'marked'

const route = useRoute()
const router = useRouter()
const convId = route.params.id
const conv = ref(null)
const messages = ref([])
const latestAgentRun = ref(null)
const agentRunEvents = ref([])
const agentRunLineage = ref(null)
const agentRunCheckpoints = ref([])
const replyText = ref('')
const replying = ref(false)
const msgContainer = ref()
const agentMeta = computed(() => parseMetadata(conv.value?.metadata_json))
const agentFrameworks = computed(() => {
  const meta = agentMeta.value
  if (!meta?.frameworks) return '-'
  const frameworks = []
  if (meta.frameworks.langgraph) frameworks.push('LangGraph')
  if (meta.frameworks.langchain) frameworks.push('LangChain')
  return frameworks.length ? frameworks.join(' + ') : '-'
})
const agentPath = computed(() => {
  const path = agentMeta.value?.graph_path || []
  return path.length ? path.join(' -> ') : '-'
})
const agentGuardrailMode = computed(() => {
  const guardrail = agentMeta.value?.guardrail
  if (!guardrail) return '-'
  if (guardrail.rule_first) return '规则优先'
  if (guardrail.knowledge_grounded) return '知识库约束'
  return '标准'
})
const agentGuardrailFlags = computed(() => {
  const flags = agentMeta.value?.guardrail?.flags || []
  return flags.length ? flags.join(', ') : '-'
})
const canResumeAgentRun = computed(() => ['waiting_human', 'waiting_human_review', 'cancelled'].includes(latestAgentRun.value?.status))
const canCancelAgentRun = computed(() => ['running', 'waiting_human', 'waiting_human_review'].includes(latestAgentRun.value?.status))
const canRerunAgentRun = computed(() => ['waiting_human', 'waiting_human_review', 'cancelled', 'resumed'].includes(latestAgentRun.value?.status))
const latestDraftMessage = computed(() => {
  const drafts = messages.value.filter(msg => msg.is_draft)
  return drafts.length ? drafts[drafts.length - 1] : null
})
const canSendDraftAgentRun = computed(() => latestAgentRun.value?.status === 'waiting_human_review' && !!latestDraftMessage.value)
const lineageChain = computed(() => agentRunLineage.value?.lineage_chain || [])
const lineageChildren = computed(() => agentRunLineage.value?.child_runs || [])
const lineageFamily = computed(() => agentRunLineage.value?.family_runs || [])

const statusType = (s) => ({ active: 'primary', waiting_human: 'warning', closed: 'info' }[s] || 'info')
const statusLabel = (s) => ({ active: '进行中', waiting_human: '待人工', closed: '已关闭' }[s] || s)
const formatTime = (t) => t ? dayjs(t).format('MM-DD HH:mm:ss') : ''
const renderContent = (c) => marked.parse(c || '', { breaks: true })
const shortRunId = (id) => id ? String(id).slice(0, 8) : '-'

function parseSources(s) {
  try { return JSON.parse(s) } catch { return [] }
}

function parseMetadata(s) {
  try { return s ? JSON.parse(s) : null } catch { return null }
}

function scrollBottom() {
  nextTick(() => {
    if (msgContainer.value) msgContainer.value.scrollTop = msgContainer.value.scrollHeight
  })
}

async function loadConversation() {
  try {
    const data = await chatApi.getConversation(convId)
    conv.value = data
    messages.value = data.messages || []
    const runs = await agentRunApi.listByConversation(convId, { limit: 1 })
    latestAgentRun.value = runs?.[0] || null
    agentRunEvents.value = []
    if (latestAgentRun.value?.id) {
      const detail = await agentRunApi.getDetail(latestAgentRun.value.id)
      latestAgentRun.value = detail
      agentRunEvents.value = (detail.events || []).slice(-8).reverse()
      agentRunCheckpoints.value = (detail.checkpoints || []).slice().reverse()
      agentRunLineage.value = await agentRunApi.getLineage(latestAgentRun.value.id)
    } else {
      agentRunCheckpoints.value = []
      agentRunLineage.value = null
    }
    scrollBottom()
  } catch { /* handled */ }
}

async function handleReply() {
  if (!replyText.value.trim()) return
  replying.value = true
  try {
    await chatApi.agentReply(convId, { content: replyText.value })
    replyText.value = ''
    await loadConversation()
  } catch { /* handled */ }
  replying.value = false
}

async function handleTransfer() {
  const { value: reason } = await ElMessageBox.prompt('请输入转接原因（可选）', '转接人工', {
    confirmButtonText: '确认转接', cancelButtonText: '取消', inputPlaceholder: '转接原因',
  }).catch(() => ({ value: null }))
  if (reason === null) return
  try {
    await chatApi.transfer(convId, { reason })
    ElMessage.success('已转接人工')
    await loadConversation()
  } catch { /* handled */ }
}

async function handleClose() {
  try {
    await ElMessageBox.confirm('确定关闭此会话？', '提示', { type: 'warning' })
    await chatApi.close(convId)
    ElMessage.success('会话已关闭')
    await loadConversation()
  } catch { /* handled */ }
}

async function sendFeedback(messageId, type) {
  try {
    await feedbackApi.create({ message_id: messageId, feedback_type: type })
    ElMessage.success('感谢反馈')
  } catch { /* handled */ }
}

async function approveDraft(msg) {
  const { value } = await ElMessageBox.prompt('可在发送前编辑草稿内容', '审批AI草稿', {
    confirmButtonText: '审批发送',
    cancelButtonText: '取消',
    inputType: 'textarea',
    inputValue: msg.content,
  }).catch(() => ({ value: null }))
  if (value === null) return
  try {
    await chatApi.approveDraft({ message_id: msg.id, edited_content: value })
    ElMessage.success('草稿已审批发送')
    await loadConversation()
  } catch { /* handled */ }
}

async function createTicketFromConv() {
  router.push({ name: 'Tickets', query: { create: true, conversation_id: convId, title: conv.value?.summary || '' } })
}

async function handleResumeAgentRun() {
  if (!latestAgentRun.value?.id) return
  const { value } = await ElMessageBox.prompt('可选填写恢复说明', '恢复 Agent 运行', {
    confirmButtonText: '恢复',
    cancelButtonText: '取消',
    inputPlaceholder: '恢复说明（可选）',
  }).catch(() => ({ value: null }))
  if (value === null) return
  try {
    await agentRunApi.resume(latestAgentRun.value.id, {
      note: value || null,
      reopen_conversation: true,
      action: 'resume_only',
    })
    ElMessage.success('Agent 运行已恢复')
    await loadConversation()
  } catch { /* handled */ }
}

async function handleSendDraftAgentRun() {
  if (!latestAgentRun.value?.id || !latestDraftMessage.value) return
  const { value } = await ElMessageBox.prompt('可在发送前编辑草稿内容', '发送草稿并完成', {
    confirmButtonText: '发送并完成',
    cancelButtonText: '取消',
    inputType: 'textarea',
    inputValue: latestDraftMessage.value.content,
  }).catch(() => ({ value: null }))
  if (value === null) return
  try {
    await agentRunApi.resume(latestAgentRun.value.id, {
      action: 'send_draft',
      edited_content: value,
      reopen_conversation: true,
    })
    ElMessage.success('草稿已发送，本次运行已完成')
    await loadConversation()
  } catch { /* handled */ }
}

async function handleRerunAgentRun() {
  if (!latestAgentRun.value?.id) return
  const { value } = await ElMessageBox.prompt('可选填写补充指示，Agent 将基于原始用户消息重新评估', '重新运行 Agent', {
    confirmButtonText: '重新运行',
    cancelButtonText: '取消',
    inputType: 'textarea',
    inputPlaceholder: '例如：请更保守地回复，或继续建议人工跟进',
  }).catch(() => ({ value: null }))
  if (value === null) return
  try {
    await agentRunApi.resume(latestAgentRun.value.id, {
      action: 'rerun_agent',
      note: value || null,
      reopen_conversation: true,
    })
    ElMessage.success('Agent 已重新运行')
    await loadConversation()
  } catch { /* handled */ }
}

async function handleCancelAgentRun() {
  if (!latestAgentRun.value?.id) return
  const { value } = await ElMessageBox.prompt('可选填写取消原因', '取消 Agent 运行', {
    confirmButtonText: '取消运行',
    cancelButtonText: '返回',
    inputPlaceholder: '取消原因（可选）',
  }).catch(() => ({ value: null }))
  if (value === null) return
  try {
    await agentRunApi.cancel(latestAgentRun.value.id, { reason: value || null })
    ElMessage.success('Agent 运行已取消')
    await loadConversation()
  } catch { /* handled */ }
}

async function handleRestoreCheckpoint(checkpoint) {
  if (!latestAgentRun.value?.id) return
  const { value } = await ElMessageBox.prompt(`将运行恢复到 Checkpoint #${checkpoint.checkpoint_no}，可选填写恢复说明`, '恢复 Checkpoint', {
    confirmButtonText: '恢复版本',
    cancelButtonText: '取消',
    inputPlaceholder: '恢复说明（可选）',
  }).catch(() => ({ value: null }))
  if (value === null) return
  try {
    await agentRunApi.restoreCheckpoint(latestAgentRun.value.id, {
      checkpoint_no: checkpoint.checkpoint_no,
      note: value || null,
      reopen_conversation: true,
    })
    ElMessage.success(`已恢复到 Checkpoint #${checkpoint.checkpoint_no}`)
    await loadConversation()
  } catch { /* handled */ }
}

onMounted(loadConversation)
</script>

<style scoped>
.conversation-detail {
  display: flex;
  gap: 16px;
  min-height: calc(100vh - 120px);
}

.detail-shell {
  background: rgba(9, 17, 38, 0.72);
  border: 1px solid rgba(102, 183, 255, 0.14);
  box-shadow: 0 26px 70px rgba(3, 10, 28, 0.36);
  backdrop-filter: blur(18px);
}

.conversation-detail :deep(.el-card__header) {
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}

.conversation-detail :deep(.el-descriptions) {
  border-radius: 18px;
  overflow: hidden;
}

.conversation-detail :deep(.el-descriptions__label),
.conversation-detail :deep(.el-descriptions__content) {
  background: linear-gradient(180deg, rgba(249, 252, 255, 0.94), rgba(232, 240, 249, 0.86));
  border-color: rgba(180, 197, 218, 0.22) !important;
  color: #31475f;
}

.detail-chat-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.detail-side-card {
  width: 340px;
  overflow-y: auto;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.detail-header-main {
  display: flex;
  align-items: center;
  gap: 10px;
}

.detail-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.detail-title {
  color: var(--text-primary);
  font-weight: 700;
}

.detail-subtitle {
  color: var(--text-muted);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.detail-header-actions {
  display: flex;
  gap: 8px;
}

.reply-bar {
  padding: 12px;
  border-top: 1px solid rgba(126, 161, 255, 0.12);
  display: flex;
  gap: 8px;
  background: rgba(4, 10, 24, 0.55);

  :deep(.el-input__wrapper) {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(232, 240, 251, 0.88));
    border-radius: 16px;
  }
}

.side-section {
  margin-top: 16px;
  padding: 14px;
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.04));
  border: 1px solid rgba(148, 163, 184, 0.1);
}

.message-feedback {
  display: flex;
  gap: 2px;
  margin-top: 4px;
}

.message-draft-actions {
  margin-top: 8px;
}

.agent-run-event {
  border: 1px solid rgba(180, 197, 218, 0.18);
  border-radius: 16px;
  padding: 8px;
  margin-bottom: 8px;
  background: linear-gradient(180deg, rgba(248, 251, 255, 0.92), rgba(232, 240, 249, 0.82));
}

.agent-run-event-title {
  font-size: 12px;
  font-weight: 600;
  color: #22394f;
}

.agent-run-event-summary {
  font-size: 12px;
  color: #617890;
  margin-top: 4px;
  line-height: 1.4;
}

.agent-run-event-time {
  font-size: 11px;
  color: #8297ad;
  margin-top: 4px;
}

.agent-run-actions {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.lineage-timeline {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.lineage-node {
  border: 1px solid rgba(180, 197, 218, 0.18);
  border-radius: 16px;
  padding: 8px;
  background: linear-gradient(180deg, rgba(248, 251, 255, 0.92), rgba(232, 240, 249, 0.82));
}

.lineage-node-main {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.lineage-node-id {
  font-size: 12px;
  font-weight: 700;
  color: #4171ff;
}

.lineage-node-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: 6px;
  font-size: 11px;
  color: #8297ad;
}

.lineage-family-row {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid rgba(180, 197, 218, 0.18);
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(248, 251, 255, 0.92), rgba(232, 240, 249, 0.82));
  color: #617890;
  font-size: 12px;
  margin-bottom: 8px;
}

.memory-card {
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(248, 251, 255, 0.92), rgba(232, 240, 249, 0.82));
  border: 1px solid rgba(180, 197, 218, 0.18);
}

.memory-summary-text {
  font-size: 13px;
  line-height: 1.6;
  color: #536a83;
}

.memory-tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.memory-meta-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
  font-size: 12px;
  color: #8398ad;
}

.memory-list-item {
  border: 1px solid rgba(180, 197, 218, 0.18);
  border-radius: 16px;
  padding: 10px;
  margin-bottom: 8px;
  background: linear-gradient(180deg, rgba(248, 251, 255, 0.92), rgba(232, 240, 249, 0.82));
}

.memory-list-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  color: #22394f;
}

.memory-list-body {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.5;
  color: #536a83;
}

.memory-list-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
  font-size: 11px;
  color: #8398ad;
}
</style>
