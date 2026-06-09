<template>
  <div class="page-container notification-manager">
    <section class="hero-banner glass-card">
      <div>
        <div class="hero-label">Notification Control</div>
        <h2>通知管理</h2>
        <p class="page-subtitle">集中管理通知渠道、自动化事件规则与发送任务状态，保持客服运营链路可观察、可追踪、可重试。</p>
      </div>
      <div class="hero-chip-row">
        <div class="hero-chip">
          <span>渠道总数</span>
          <strong>{{ channels.length }}</strong>
        </div>
        <div class="hero-chip">
          <span>启用渠道</span>
          <strong>{{ enabledChannelCount }}</strong>
        </div>
        <div class="hero-chip">
          <span>规则数量</span>
          <strong>{{ rules.length }}</strong>
        </div>
        <div class="hero-chip">
          <span>失败日志</span>
          <strong>{{ failedLogCount }}</strong>
        </div>
      </div>
    </section>

    <el-tabs v-model="activeTab" class="notification-tabs">
      <el-tab-pane label="通知渠道" name="channels">
        <section class="panel-surface">
          <div class="toolbar-shell">
            <div>
              <h3>渠道控制台</h3>
              <p>管理邮件、钉钉、企微、Telegram 与站内通知渠道。</p>
            </div>
            <div class="toolbar-group">
              <el-button type="primary" @click="showCreateChannel = true">添加渠道</el-button>
            </div>
          </div>

          <el-table :data="channels" v-loading="loadingChannels" stripe class="dashboard-table">
            <el-table-column prop="name" label="渠道名称" min-width="150" />
            <el-table-column label="类型" width="120" align="center">
              <template #default="{ row }">
                <el-tag size="small">{{ channelTypeLabel(row.channel_type) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="90" align="center">
              <template #default="{ row }">
                <el-tag :type="row.is_enabled ? 'success' : 'info'" size="small">{{ row.is_enabled ? '启用' : '禁用' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="创建时间" width="180">
              <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="250" fixed="right">
              <template #default="{ row }">
                <el-button size="small" link @click="handleToggleChannel(row)">{{ row.is_enabled ? '禁用' : '启用' }}</el-button>
                <el-button size="small" type="primary" link @click="handleTestChannel(row)">测试</el-button>
                <el-button size="small" link @click="handleEditChannel(row)">编辑</el-button>
                <el-button size="small" type="danger" link @click="handleDeleteChannel(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </section>
      </el-tab-pane>

      <el-tab-pane label="通知规则" name="rules">
        <section class="panel-surface">
          <div class="toolbar-shell">
            <div>
              <h3>事件规则</h3>
              <p>将新工单、SLA 预警、评测完成、草稿审批等事件自动路由到对应渠道。</p>
            </div>
            <div class="toolbar-group">
              <el-button type="primary" @click="showCreateRule = true">添加规则</el-button>
            </div>
          </div>

          <el-table :data="rules" v-loading="loadingRules" stripe class="dashboard-table">
            <el-table-column label="事件类型" width="180">
              <template #default="{ row }">
                <el-tag size="small" type="warning">{{ eventTypeLabel(row.event_type) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="通知渠道" min-width="150">
              <template #default="{ row }">{{ getChannelName(row.channel_id) }}</template>
            </el-table-column>
            <el-table-column label="条件" min-width="200" show-overflow-tooltip>
              <template #default="{ row }">{{ row.conditions_json ? JSON.stringify(row.conditions_json) : '无附加条件' }}</template>
            </el-table-column>
            <el-table-column label="状态" width="90" align="center">
              <template #default="{ row }">
                <el-tag :type="row.is_enabled ? 'success' : 'info'" size="small">{{ row.is_enabled ? '启用' : '禁用' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button size="small" link @click="handleToggleRule(row)">{{ row.is_enabled ? '禁用' : '启用' }}</el-button>
                <el-button size="small" type="danger" link @click="handleDeleteRule(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </section>
      </el-tab-pane>

      <el-tab-pane label="发送日志" name="logs">
        <section class="panel-surface">
          <div class="toolbar-shell">
            <div>
              <h3>发送任务日志</h3>
              <p>查看发送结果、任务状态和失败重试，确保通知链路持续在线。</p>
            </div>
            <div class="toolbar-group">
              <el-tag :type="hasActiveLogJobs ? 'warning' : 'success'">{{ hasActiveLogJobs ? '任务执行中' : '任务稳定' }}</el-tag>
            </div>
          </div>

          <el-table :data="logs" v-loading="loadingLogs" stripe class="dashboard-table">
            <el-table-column label="事件" width="150">
              <template #default="{ row }">
                <el-tag size="small" type="warning">{{ eventTypeLabel(row.event_type) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
            <el-table-column prop="content" label="内容" min-width="250" show-overflow-tooltip />
            <el-table-column label="状态" width="90" align="center">
              <template #default="{ row }">
                <el-tag :type="row.status === 'sent' ? 'success' : row.status === 'failed' ? 'danger' : 'info'" size="small">
                  {{ { sent: '已发送', failed: '失败', pending: '待发' }[row.status] }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="任务" width="90" align="center">
              <template #default="{ row }">
                <el-tag :type="jobStatusType(row.job_status)" size="small">{{ jobStatusLabel(row.job_status) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="error_message" label="错误信息" min-width="200" show-overflow-tooltip />
            <el-table-column label="时间" width="180">
              <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="90" fixed="right">
              <template #default="{ row }">
                <el-button v-if="row.status === 'failed'" size="small" type="primary" link @click="handleRetryLog(row)">重试</el-button>
              </template>
            </el-table-column>
          </el-table>
        </section>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="showCreateChannel" :title="editingChannel ? '编辑通知渠道' : '添加通知渠道'" width="600px" class="control-dialog">
      <el-form :model="channelForm" label-width="100px">
        <el-form-item label="渠道名称" required>
          <el-input v-model="channelForm.name" placeholder="如: 技术部钉钉群" />
        </el-form-item>
        <el-form-item label="渠道类型" required>
          <el-select v-model="channelForm.channel_type" :disabled="!!editingChannel" style="width:100%">
            <el-option label="邮件 (SMTP)" value="email" />
            <el-option label="钉钉机器人" value="dingtalk" />
            <el-option label="企业微信" value="wecom" />
            <el-option label="Telegram" value="telegram" />
            <el-option label="站内通知" value="in_app" />
          </el-select>
        </el-form-item>

        <template v-if="channelForm.channel_type === 'email'">
          <el-form-item label="SMTP服务器"><el-input v-model="channelForm.config.smtp_host" placeholder="smtp.example.com" /></el-form-item>
          <el-form-item label="端口"><el-input-number v-model="channelForm.config.smtp_port" :min="1" :max="65535" /></el-form-item>
          <el-form-item label="用户名"><el-input v-model="channelForm.config.smtp_user" /></el-form-item>
          <el-form-item label="密码"><el-input v-model="channelForm.config.smtp_password" type="password" show-password /></el-form-item>
          <el-form-item label="发件人"><el-input v-model="channelForm.config.smtp_from" placeholder="noreply@example.com" /></el-form-item>
          <el-form-item label="收件人">
            <el-input v-model="channelForm.config.recipients_str" type="textarea" :rows="2" placeholder="多个邮箱用逗号分隔" />
          </el-form-item>
        </template>

        <template v-if="channelForm.channel_type === 'dingtalk'">
          <el-form-item label="Webhook"><el-input v-model="channelForm.config.webhook" placeholder="https://oapi.dingtalk.com/robot/send?access_token=..." /></el-form-item>
        </template>

        <template v-if="channelForm.channel_type === 'wecom'">
          <el-form-item label="Webhook"><el-input v-model="channelForm.config.webhook" placeholder="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..." /></el-form-item>
        </template>

        <template v-if="channelForm.channel_type === 'telegram'">
          <el-form-item label="Bot Token"><el-input v-model="channelForm.config.bot_token" /></el-form-item>
          <el-form-item label="Chat ID"><el-input v-model="channelForm.config.chat_id" /></el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="showCreateChannel = false; editingChannel = null">取消</el-button>
        <el-button type="primary" @click="handleSaveChannel" :loading="savingChannel">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showCreateRule" title="添加通知规则" width="500px" class="control-dialog">
      <el-form :model="ruleForm" label-width="100px">
        <el-form-item label="通知渠道" required>
          <el-select v-model="ruleForm.channel_id" style="width:100%">
            <el-option v-for="ch in channels" :key="ch.id" :label="ch.name" :value="ch.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="事件类型" required>
          <el-select v-model="ruleForm.event_type" style="width:100%">
            <el-option label="新工单创建" value="new_ticket" />
            <el-option label="工单分配" value="ticket_assigned" />
            <el-option label="工单关闭" value="ticket_closed" />
            <el-option label="AI低置信度" value="low_confidence" />
            <el-option label="转人工" value="human_takeover" />
            <el-option label="SLA预警" value="sla_warning" />
            <el-option label="SLA升级" value="sla_escalated" />
            <el-option label="新反馈" value="new_feedback" />
            <el-option label="评测完成" value="eval_completed" />
            <el-option label="草稿待审批" value="draft_waiting_approval" />
          </el-select>
        </el-form-item>
        <el-form-item label="附加条件">
          <el-input v-model="ruleForm.conditions_str" type="textarea" :rows="3" placeholder='JSON格式，如: {"priority":"high"}（可选）' />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateRule = false">取消</el-button>
        <el-button type="primary" @click="handleSaveRule" :loading="savingRule">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { notificationApi } from '@/api/modules'
import { ElMessage, ElMessageBox } from 'element-plus'

const activeTab = ref('channels')
const channels = ref([])
const rules = ref([])
const logs = ref([])
const loadingChannels = ref(false)
const loadingRules = ref(false)
const loadingLogs = ref(false)
let logPollTimer = null

const showCreateChannel = ref(false)
const showCreateRule = ref(false)
const editingChannel = ref(null)
const savingChannel = ref(false)
const savingRule = ref(false)

const defaultConfig = () => ({ smtp_host: '', smtp_port: 587, smtp_user: '', smtp_password: '', smtp_from: '', recipients_str: '', webhook: '', bot_token: '', chat_id: '' })
const channelForm = ref({ name: '', channel_type: 'email', config: defaultConfig() })
const ruleForm = ref({ channel_id: '', event_type: '', conditions_str: '' })
const hasActiveLogJobs = computed(() => logs.value.some(log => ['pending', 'running'].includes(log.job_status)))
const enabledChannelCount = computed(() => channels.value.filter(item => item.is_enabled).length)
const failedLogCount = computed(() => logs.value.filter(item => item.status === 'failed').length)

function channelTypeLabel(t) {
  return { email: '邮件', dingtalk: '钉钉', wecom: '企业微信', telegram: 'Telegram', in_app: '站内' }[t] || t
}
function eventTypeLabel(t) {
  return { new_ticket: '新工单', ticket_assigned: '工单分配', ticket_closed: '工单关闭', low_confidence: 'AI低置信度', human_takeover: '转人工', sla_warning: 'SLA预警', sla_escalated: 'SLA升级', new_feedback: '新反馈', eval_completed: '评测完成', draft_waiting_approval: '草稿待审批' }[t] || t
}
function getChannelName(id) {
  return channels.value.find(c => c.id === id)?.name || id
}
function formatTime(t) {
  return t ? new Date(t).toLocaleString('zh-CN') : '-'
}
function jobStatusLabel(status) {
  return { pending: '排队中', running: '执行中', completed: '已完成', failed: '失败' }[status] || (status || '-')
}
function jobStatusType(status) {
  return { pending: 'info', running: 'warning', completed: 'success', failed: 'danger' }[status] || 'info'
}

async function loadChannels() {
  loadingChannels.value = true
  try { channels.value = await notificationApi.listChannels() } finally { loadingChannels.value = false }
}
async function loadRules() {
  loadingRules.value = true
  try { rules.value = await notificationApi.listRules() } finally { loadingRules.value = false }
}
async function loadLogs() {
  loadingLogs.value = true
  try {
    logs.value = await notificationApi.listLogs()
    syncLogPolling()
  } finally { loadingLogs.value = false }
}

function syncLogPolling() {
  if (hasActiveLogJobs.value && !logPollTimer) {
    logPollTimer = window.setInterval(() => {
      loadLogs()
    }, 5000)
    return
  }
  if (!hasActiveLogJobs.value && logPollTimer) {
    window.clearInterval(logPollTimer)
    logPollTimer = null
  }
}

function handleEditChannel(ch) {
  editingChannel.value = ch
  const cfg = ch.config_json || {}
  channelForm.value = {
    name: ch.name,
    channel_type: ch.channel_type,
    config: { ...defaultConfig(), ...cfg, recipients_str: (cfg.recipients || []).join(', ') },
  }
  showCreateChannel.value = true
}

function buildConfigPayload() {
  const c = channelForm.value.config
  const t = channelForm.value.channel_type
  if (t === 'email') {
    return { smtp_host: c.smtp_host, smtp_port: c.smtp_port, smtp_user: c.smtp_user, smtp_password: c.smtp_password, smtp_from: c.smtp_from, recipients: c.recipients_str.split(',').map(s => s.trim()).filter(Boolean) }
  } else if (t === 'dingtalk' || t === 'wecom') {
    return { webhook: c.webhook }
  } else if (t === 'telegram') {
    return { bot_token: c.bot_token, chat_id: c.chat_id }
  }
  return {}
}

async function handleSaveChannel() {
  if (!channelForm.value.name.trim()) return ElMessage.warning('请输入渠道名称')
  savingChannel.value = true
  try {
    const payload = { name: channelForm.value.name, channel_type: channelForm.value.channel_type, config_json: buildConfigPayload() }
    if (editingChannel.value) {
      await notificationApi.updateChannel(editingChannel.value.id, payload)
    } else {
      await notificationApi.createChannel(payload)
    }
    ElMessage.success('保存成功')
    showCreateChannel.value = false
    editingChannel.value = null
    channelForm.value = { name: '', channel_type: 'email', config: defaultConfig() }
    await loadChannels()
  } finally { savingChannel.value = false }
}

async function handleToggleChannel(ch) {
  await notificationApi.updateChannel(ch.id, { is_enabled: !ch.is_enabled })
  ElMessage.success(ch.is_enabled ? '已禁用' : '已启用')
  await loadChannels()
}

async function handleTestChannel(ch) {
  try {
    await notificationApi.testChannel({ channel_id: ch.id })
    ElMessage.success('测试通知任务已提交')
    await loadLogs()
  } catch (e) {
    ElMessage.error(e.response?.data?.detail || '测试失败')
  }
}

async function handleDeleteChannel(ch) {
  await ElMessageBox.confirm(`确定删除渠道「${ch.name}」？关联的规则将一并删除。`, '确认', { type: 'warning' })
  await notificationApi.deleteChannel(ch.id)
  ElMessage.success('已删除')
  await Promise.all([loadChannels(), loadRules()])
}

async function handleSaveRule() {
  if (!ruleForm.value.channel_id || !ruleForm.value.event_type) return ElMessage.warning('请选择渠道和事件类型')
  savingRule.value = true
  try {
    let conditions = null
    if (ruleForm.value.conditions_str.trim()) {
      try { conditions = JSON.parse(ruleForm.value.conditions_str) } catch { return ElMessage.error('条件JSON格式错误') }
    }
    await notificationApi.createRule({ channel_id: ruleForm.value.channel_id, event_type: ruleForm.value.event_type, conditions_json: conditions })
    ElMessage.success('规则已创建')
    showCreateRule.value = false
    ruleForm.value = { channel_id: '', event_type: '', conditions_str: '' }
    await loadRules()
  } finally { savingRule.value = false }
}

async function handleToggleRule(r) {
  await notificationApi.updateRule(r.id, { is_enabled: !r.is_enabled })
  ElMessage.success(r.is_enabled ? '已禁用' : '已启用')
  await loadRules()
}

async function handleDeleteRule(r) {
  await ElMessageBox.confirm('确定删除此通知规则？', '确认', { type: 'warning' })
  await notificationApi.deleteRule(r.id)
  ElMessage.success('已删除')
  await loadRules()
}

async function handleRetryLog(log) {
  try {
    await notificationApi.retryLog(log.id)
    ElMessage.success('重试任务已提交')
    await loadLogs()
  } catch (e) {
    ElMessage.error(e.response?.data?.detail || '重试失败')
  }
}

onMounted(() => {
  loadChannels()
  loadRules()
  loadLogs()
})

onBeforeUnmount(() => {
  if (logPollTimer) {
    window.clearInterval(logPollTimer)
    logPollTimer = null
  }
})
</script>

<style scoped lang="scss">
.notification-manager {
  gap: 18px;
}

.hero-label {
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(153, 241, 255, 0.88);
  background: rgba(43, 213, 255, 0.1);
  border: 1px solid rgba(93, 226, 255, 0.18);
  margin-bottom: 12px;
}

.notification-tabs {
  :deep(.el-tabs__content) {
    overflow: visible;
  }
}

.toolbar-shell h3 {
  margin: 0;
  font-size: 18px;
  color: var(--text-primary);
}

.toolbar-shell p {
  margin: 6px 0 0;
  color: var(--text-secondary);
  font-size: 13px;
}

.notification-manager :deep(.el-tabs__nav-wrap::after) {
  background: rgba(148, 163, 184, 0.12);
}

.notification-manager :deep(.el-dialog__body .el-form) {
  padding-top: 6px;
}
</style>
