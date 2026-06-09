<template>
  <div class="page-container">
    <div class="hero-banner">
      <div>
        <h2>工单管理</h2>
        <p class="page-subtitle">统一追踪优先级、SLA 风险、人工处理进度和自动升级动作，避免高风险问题漏跟进。</p>
        <div class="hero-chip-row">
          <div class="hero-chip">当前队列 {{ queueLabel(activeQueue) }}</div>
          <div class="hero-chip">开放工单 {{ slaSummary.total_open_tickets || 0 }}</div>
          <div class="hero-chip">即将超时 {{ slaSummary.warning_count || 0 }}</div>
          <div class="hero-chip">已超时 {{ slaSummary.breached_count || 0 }}</div>
          <div class="hero-chip">自动预警 {{ slaAutoStatus.enabled ? '开启' : '关闭' }}</div>
          <div class="hero-chip">已勾选 {{ selectedTicketIds.length }}</div>
        </div>
      </div>
      <div class="toolbar-group">
        <el-select v-model="batchAssignUserId" placeholder="批量分配给" clearable style="width: 180px">
          <el-option
            v-for="member in assignableUsers"
            :key="member.id"
            :label="member.name"
            :value="member.id"
          />
        </el-select>
        <el-button
          type="primary"
          plain
          :disabled="selectedTicketIds.length === 0 || !batchAssignUserId"
          :loading="batchAssigning"
          @click="handleBatchAssign"
        >
          批量分配
        </el-button>
        <el-button :loading="notifyingSla" @click="handleNotifySla">派发SLA预警</el-button>
        <el-button :loading="escalatingSla" type="warning" @click="handleEscalateSla">执行SLA升级</el-button>
        <el-button @click="openPolicyDialog">SLA策略</el-button>
        <el-button type="primary" @click="showCreate = true" :icon="Plus">新建工单</el-button>
      </div>
    </div>

    <el-card class="panel-surface">
      <div class="sla-auto-status">
        <el-tag :type="slaAutoStatus.enabled ? 'success' : 'info'" size="small">
          {{ slaAutoStatus.enabled ? '自动预警已开启' : '自动预警未开启' }}
        </el-tag>
        <span class="sla-auto-status-text">扫描间隔：{{ slaAutoStatus.interval_seconds || 0 }} 秒</span>
        <span class="sla-auto-status-text">最近扫描：{{ formatTime(slaAutoStatus.last_finished_at) || '-' }}</span>
        <span class="sla-auto-status-text">最近派发：{{ slaAutoStatus.last_dispatched_count || 0 }}</span>
        <span class="sla-auto-status-text">最近升级：{{ slaAutoStatus.last_escalated_count || 0 }}</span>
        <span v-if="slaAutoStatus.last_error" class="sla-auto-status-error">最近错误：{{ slaAutoStatus.last_error }}</span>
      </div>

      <el-row :gutter="12" style="margin-bottom:16px">
        <el-col :span="6">
          <div class="sla-summary-card">
            <div class="sla-summary-title">开放工单</div>
            <div class="sla-summary-value">{{ slaSummary.total_open_tickets || 0 }}</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="sla-summary-card warning">
            <div class="sla-summary-title">即将超时</div>
            <div class="sla-summary-value">{{ slaSummary.warning_count || 0 }}</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="sla-summary-card danger">
            <div class="sla-summary-title">已超时</div>
            <div class="sla-summary-value">{{ slaSummary.breached_count || 0 }}</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="sla-summary-card info">
            <div class="sla-summary-title">首响风险</div>
            <div class="sla-summary-value">{{ (slaSummary.first_response_warning_count || 0) + (slaSummary.first_response_breached_count || 0) }}</div>
          </div>
        </el-col>
      </el-row>

      <div style="margin-bottom:16px;display:flex;gap:12px;flex-wrap:wrap">
        <el-radio-group v-model="activeQueue" @change="handleQueueChange" class="segment-switch">
          <el-radio-button label="all">全部</el-radio-button>
          <el-radio-button label="mine">我的工单</el-radio-button>
          <el-radio-button label="urgent">高优先级</el-radio-button>
          <el-radio-button label="pending">待跟进</el-radio-button>
        </el-radio-group>
        <el-input v-model="keyword" placeholder="搜索工单号、标题、联系人" clearable style="width:220px" @keyup.enter="loadTickets" @clear="loadTickets" />
        <el-select v-model="filters.status" placeholder="状态筛选" clearable @change="loadTickets" style="width:140px">
          <el-option label="待处理" value="open" />
          <el-option label="处理中" value="in_progress" />
          <el-option label="等待中" value="pending" />
          <el-option label="已解决" value="resolved" />
          <el-option label="已关闭" value="closed" />
        </el-select>
        <el-select v-model="filters.priority" placeholder="优先级" clearable @change="loadTickets" style="width:120px">
          <el-option label="紧急" value="urgent" />
          <el-option label="高" value="high" />
          <el-option label="中" value="medium" />
          <el-option label="低" value="low" />
        </el-select>
        <el-select v-model="filters.category" placeholder="分类" clearable @change="loadTickets" style="width:140px">
          <el-option label="通用" value="general" />
          <el-option label="技术" value="technical" />
          <el-option label="账单" value="billing" />
          <el-option label="投诉" value="complaint" />
          <el-option label="功能需求" value="feature_request" />
        </el-select>
        <el-select v-model="filters.sla_status" placeholder="SLA状态" clearable @change="loadTickets" style="width:160px">
          <el-option label="正常" value="on_track" />
          <el-option label="预警" value="warning" />
          <el-option label="已超时" value="breached" />
          <el-option label="已达标" value="met" />
        </el-select>
      </div>

      <el-table class="dashboard-table" :data="tickets" v-loading="loading" @row-click="goDetail" @selection-change="handleSelectionChange" style="cursor:pointer">
        <el-table-column type="selection" width="50" />
        <el-table-column prop="ticket_number" label="工单号" width="110" />
        <el-table-column prop="title" label="标题" show-overflow-tooltip />
        <el-table-column prop="category" label="分类" width="90">
          <template #default="{ row }">{{ catLabel(row.category) }}</template>
        </el-table-column>
        <el-table-column prop="priority" label="优先级" width="80">
          <template #default="{ row }">
            <span :class="'priority-badge ' + row.priority">{{ priLabel(row.priority) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="stType(row.status)" size="small">{{ stLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sla_status" label="SLA" width="110">
          <template #default="{ row }">
            <el-tag :type="slaTagType(row.sla_status)" size="small">{{ slaLabel(row.sla_status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sla_deadline" label="解决时限" width="160">
          <template #default="{ row }">
            <span>{{ formatTime(row.sla_deadline) || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="created_by" label="创建者" width="80">
          <template #default="{ row }">
            <el-tag :type="row.created_by === 'ai' ? 'warning' : ''" size="small">{{ row.created_by === 'ai' ? 'AI' : '人工' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="160">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
      </el-table>
      <div style="margin-top:16px;display:flex;justify-content:flex-end">
        <el-pagination v-model:current-page="page" :page-size="20" :total="total" layout="total, prev, pager, next" @current-change="loadTickets" />
      </div>
    </el-card>

    <el-dialog v-model="showPolicies" title="SLA策略管理" width="860px">
      <div style="display:flex;justify-content:flex-end;margin-bottom:12px">
        <el-button type="primary" @click="addPolicyRow">新增策略</el-button>
      </div>
      <el-table :data="policies" v-loading="policyLoading">
        <el-table-column label="名称" min-width="170">
          <template #default="{ row }"><el-input v-model="row.name" /></template>
        </el-table-column>
        <el-table-column label="分类" width="120">
          <template #default="{ row }">
            <el-select v-model="row.category" clearable>
              <el-option label="通用" value="general" />
              <el-option label="技术" value="technical" />
              <el-option label="账单" value="billing" />
              <el-option label="投诉" value="complaint" />
              <el-option label="功能需求" value="feature_request" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="优先级" width="120">
          <template #default="{ row }">
            <el-select v-model="row.priority" clearable>
              <el-option label="低" value="low" />
              <el-option label="中" value="medium" />
              <el-option label="高" value="high" />
              <el-option label="紧急" value="urgent" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="首响(分)" width="110">
          <template #default="{ row }"><el-input-number v-model="row.first_response_minutes" :min="1" :max="10080" /></template>
        </el-table-column>
        <el-table-column label="解决(分)" width="110">
          <template #default="{ row }"><el-input-number v-model="row.resolution_minutes" :min="1" :max="43200" /></template>
        </el-table-column>
        <el-table-column label="预警(分)" width="110">
          <template #default="{ row }"><el-input-number v-model="row.warning_before_minutes" :min="1" :max="10080" /></template>
        </el-table-column>
        <el-table-column label="启用" width="90">
          <template #default="{ row }"><el-switch v-model="row.is_active" /></template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click.stop="savePolicy(row)">保存</el-button>
            <el-button link type="danger" @click.stop="removePolicy(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <!-- Create Ticket Dialog -->
    <el-dialog v-model="showCreate" title="新建工单" width="560px">
      <el-form :model="form" label-position="top">
        <el-form-item label="标题" required>
          <el-input v-model="form.title" placeholder="工单标题" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" rows="4" placeholder="详细描述问题" />
        </el-form-item>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="分类">
              <el-select v-model="form.category" style="width:100%">
                <el-option label="通用" value="general" />
                <el-option label="技术" value="technical" />
                <el-option label="账单" value="billing" />
                <el-option label="投诉" value="complaint" />
                <el-option label="功能需求" value="feature_request" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="优先级">
              <el-select v-model="form.priority" style="width:100%">
                <el-option label="低" value="low" />
                <el-option label="中" value="medium" />
                <el-option label="高" value="high" />
                <el-option label="紧急" value="urgent" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="联系人">
              <el-input v-model="form.contact_name" placeholder="联系人姓名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系邮箱">
              <el-input v-model="form.contact_email" placeholder="联系邮箱" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="showCreate = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ticketApi, slaApi, userApi } from '@/api/modules'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const creating = ref(false)
const showCreate = ref(false)
const showPolicies = ref(false)
const notifyingSla = ref(false)
const escalatingSla = ref(false)
const tickets = ref([])
const policies = ref([])
const policyLoading = ref(false)
const slaSummary = ref({})
const slaAutoStatus = ref({})
const assignableUsers = ref([])
const total = ref(0)
const page = ref(1)
const filters = reactive({ status: '', priority: '', category: '', sla_status: '' })
const form = reactive({ title: '', description: '', category: 'general', priority: 'medium', contact_name: '', contact_email: '', conversation_id: null })
const activeQueue = ref('all')
const keyword = ref('')
const selectedTicketIds = ref([])
const batchAssignUserId = ref('')
const batchAssigning = ref(false)

const catLabel = (c) => ({ general:'通用', technical:'技术', billing:'账单', complaint:'投诉', feature_request:'功能需求' }[c] || c)
const priLabel = (p) => ({ urgent:'紧急', high:'高', medium:'中', low:'低' }[p] || p)
const stType = (s) => ({ open:'primary', in_progress:'warning', pending:'info', resolved:'success', closed:'info' }[s] || 'info')
const stLabel = (s) => ({ open:'待处理', in_progress:'处理中', pending:'等待', resolved:'已解决', closed:'已关闭' }[s] || s)
const slaTagType = (s) => ({ on_track:'success', warning:'warning', breached:'danger', met:'success', not_configured:'info' }[s] || 'info')
const slaLabel = (s) => ({ on_track:'正常', warning:'预警', breached:'已超时', met:'已达标', not_configured:'未配置' }[s] || s || '-')
const queueLabel = (q) => ({ all: '全部工单', mine: '我的工单', urgent: '高优先级', pending: '待跟进' }[q] || q)
const formatTime = (t) => t ? dayjs(t).format('MM-DD HH:mm') : ''

async function loadTickets() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      page_size: 20,
      ...Object.fromEntries(Object.entries(filters).filter(([,v]) => v)),
      assigned_to_me: activeQueue.value === 'mine' || undefined,
      keyword: keyword.value || undefined,
    }
    if (activeQueue.value === 'urgent' && !params.priority) params.priority = 'urgent'
    if (activeQueue.value === 'pending' && !params.status) params.status = 'pending'
    const res = await ticketApi.list(params)
    tickets.value = res.items || []
    total.value = res.total || 0
  } catch { /* handled */ }
  loading.value = false
}

function handleQueueChange(value) {
  page.value = 1
  if (value === 'urgent') {
    filters.priority = 'urgent'
    filters.status = ''
  } else if (value === 'pending') {
    filters.status = 'pending'
    filters.priority = ''
  } else {
    filters.status = ''
    filters.priority = ''
  }
  loadTickets()
}

async function loadSlaSummary() {
  try {
    slaSummary.value = await slaApi.scan({ limit: 10 })
  } catch { /* handled */ }
}

async function loadSlaAutoStatus() {
  try {
    slaAutoStatus.value = await slaApi.autoStatus()
  } catch { /* handled */ }
}

async function loadPolicies() {
  policyLoading.value = true
  try {
    policies.value = await slaApi.listPolicies()
  } catch { /* handled */ }
  policyLoading.value = false
}

async function loadAssignableUsers() {
  try {
    const users = await userApi.list()
    assignableUsers.value = (users || []).filter((item) => item.is_active)
  } catch {
    assignableUsers.value = []
  }
}

async function openPolicyDialog() {
  showPolicies.value = true
  await loadPolicies()
}

async function handleNotifySla() {
  notifyingSla.value = true
  try {
    const result = await slaApi.scanNotify({ limit: 20, dedupe_window_minutes: 60 })
    ElMessage.success(`预警派发完成：发送 ${result.dispatched_count}，跳过 ${result.skipped_count}`)
    await loadSlaSummary()
    await loadSlaAutoStatus()
  } catch { /* handled */ }
  notifyingSla.value = false
}

async function handleEscalateSla() {
  escalatingSla.value = true
  try {
    const result = await slaApi.scanEscalate({ limit: 20, dedupe_window_minutes: 1440 })
    ElMessage.success(`SLA升级完成：升级 ${result.escalated_count}，跳过 ${result.skipped_count}`)
    await loadTickets()
    await loadSlaSummary()
    await loadSlaAutoStatus()
  } catch { /* handled */ }
  escalatingSla.value = false
}

function handleSelectionChange(rows) {
  selectedTicketIds.value = rows.map((row) => row.id)
}

async function handleBatchAssign() {
  if (!selectedTicketIds.value.length || !batchAssignUserId.value) return
  await ElMessageBox.confirm(`确定把选中的 ${selectedTicketIds.value.length} 张工单分配给该成员吗？`, '批量分配工单', {
    type: 'warning',
  })
  batchAssigning.value = true
  try {
    const result = await ticketApi.batchAssign({
      ticket_ids: selectedTicketIds.value,
      assigned_to: batchAssignUserId.value,
    })
    ElMessage.success(`批量分配完成：处理 ${result.processed_count}，跳过 ${result.skipped_count}`)
    selectedTicketIds.value = []
    await loadTickets()
  } finally {
    batchAssigning.value = false
  }
}

function addPolicyRow() {
  policies.value.unshift({
    id: null,
    name: '新策略',
    category: '',
    priority: '',
    first_response_minutes: 60,
    resolution_minutes: 480,
    warning_before_minutes: 30,
    is_active: true,
  })
}

async function savePolicy(row) {
  try {
    const payload = {
      name: row.name,
      category: row.category || null,
      priority: row.priority || null,
      first_response_minutes: row.first_response_minutes,
      resolution_minutes: row.resolution_minutes,
      warning_before_minutes: row.warning_before_minutes,
      is_active: row.is_active,
    }
    if (row.id) {
      await slaApi.updatePolicy(row.id, payload)
    } else {
      await slaApi.createPolicy(payload)
    }
    ElMessage.success('SLA策略已保存')
    await loadPolicies()
    await loadTickets()
    await loadSlaSummary()
  } catch { /* handled */ }
}

async function removePolicy(row) {
  if (!row.id) {
    policies.value = policies.value.filter((item) => item !== row)
    return
  }
  try {
    await slaApi.deletePolicy(row.id)
    ElMessage.success('SLA策略已删除')
    await loadPolicies()
    await loadTickets()
    await loadSlaSummary()
  } catch { /* handled */ }
}

function goDetail(row) { router.push(`/tickets/${row.id}`) }

async function handleCreate() {
  if (!form.title) return ElMessage.warning('请输入标题')
  creating.value = true
  try {
    await ticketApi.create(form)
    ElMessage.success('工单已创建')
    showCreate.value = false
    form.title = ''; form.description = ''
    await loadTickets()
  } catch { /* handled */ }
  creating.value = false
}

onMounted(() => {
  if (route.query.create) { showCreate.value = true; form.title = route.query.title || ''; form.conversation_id = route.query.conversation_id || null }
  loadTickets()
  loadSlaSummary()
  loadSlaAutoStatus()
  loadAssignableUsers()
})
</script>

<style scoped>
.page-container :deep(.dashboard-table) {
  border-radius: 24px;
  overflow: hidden;
  box-shadow: 0 20px 44px rgba(5, 15, 25, 0.14);
}

.page-container :deep(.dashboard-table .el-table__inner-wrapper::before) {
  display: none;
}

.page-container :deep(.dashboard-table .cell) {
  color: #3b526a;
  font-weight: 500;
}

.page-container :deep(.el-dialog__body .el-table) {
  border-radius: 22px;
  overflow: hidden;
}

.page-container :deep(.el-dialog__body .el-input-number),
.page-container :deep(.el-dialog__body .el-switch) {
  width: 100%;
}

.sla-auto-status {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(148, 163, 184, 0.12);
}

.sla-auto-status-text {
  font-size: 12px;
  color: #9ab0c7;
}

.sla-auto-status-error {
  font-size: 12px;
  color: #dc2626;
}

.sla-summary-card {
  padding: 14px 16px;
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(250, 252, 255, 0.92), rgba(231, 239, 248, 0.8));
  border: 1px solid rgba(180, 197, 218, 0.22);
  box-shadow: 0 16px 32px rgba(5, 15, 25, 0.1);
}

.sla-summary-card.warning {
  background: linear-gradient(180deg, rgba(255, 247, 226, 0.94), rgba(255, 237, 196, 0.8));
  border-color: rgba(255, 191, 105, 0.22);
}

.sla-summary-card.danger {
  background: linear-gradient(180deg, rgba(255, 239, 244, 0.94), rgba(252, 223, 231, 0.84));
  border-color: rgba(255, 123, 150, 0.22);
}

.sla-summary-card.info {
  background: linear-gradient(180deg, rgba(236, 249, 255, 0.94), rgba(216, 241, 248, 0.84));
  border-color: rgba(99, 230, 255, 0.22);
}

.sla-summary-title {
  font-size: 13px;
  color: #72859b;
}

.sla-summary-value {
  margin-top: 6px;
  font-size: 24px;
  font-weight: 700;
  color: #203449;
}
</style>
