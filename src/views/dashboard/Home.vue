<template>
  <div class="page-container cockpit-page">
    <section class="hero-panel glass-card">
      <div class="hero-copy">
        <div class="hero-kicker">Enterprise AI Service Ops</div>
        <h2>把知识库、工单、人工审批和 Agent 决策放进同一块运营驾驶舱。</h2>
        <p>
          {{ userStore.user?.name }}，当前工作台聚焦于会话效率、SLA 风险与待处理事项，
          让客服团队能更快判断哪里需要人工接管，哪里可以放心交给 AI。
        </p>
        <div class="hero-actions">
          <el-button type="primary" @click="$router.push('/conversations')">进入会话中心</el-button>
          <el-button plain @click="$router.push('/analytics')">查看运行态分析</el-button>
        </div>
      </div>
      <div class="hero-radar">
        <div class="radar-shell">
          <div class="radar-core" />
          <div class="radar-ring ring-a" />
          <div class="radar-ring ring-b" />
          <div class="radar-ring ring-c" />
          <div class="radar-scan" />
        </div>
        <div class="hero-metrics">
          <div class="metric-chip">
            <span>AI解决率</span>
            <strong>{{ overview.ai_resolve_rate || 0 }}%</strong>
          </div>
          <div class="metric-chip">
            <span>SLA达标率</span>
            <strong>{{ overview.sla_met_rate || 0 }}%</strong>
          </div>
        </div>
      </div>
    </section>

    <el-row :gutter="18" class="hero-stats">
      <el-col :span="6" v-for="stat in statsCards" :key="stat.label">
        <div class="stat-card stat-panel">
          <div class="stat-topline">{{ stat.label }}</div>
          <div class="stat-value">{{ stat.value }}</div>
          <div class="stat-foot">{{ stat.foot }}</div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="18" class="dashboard-grid">
      <el-col :span="15">
        <div class="glass-card panel-block">
          <div class="panel-header">
            <div>
              <div class="section-title">最近会话流</div>
              <div class="section-subtitle">优先显示需要人工判断的动态会话</div>
            </div>
            <el-button text type="primary" @click="$router.push('/conversations')">查看全部</el-button>
          </div>
          <div class="conversation-stack" v-loading="loading">
            <div v-for="row in recentConversations" :key="row.id" class="conversation-row" @click="$router.push(`/conversations/${row.id}`)">
              <div class="conversation-avatar">{{ (row.visitor_name || '匿').charAt(0) }}</div>
              <div class="conversation-content">
                <div class="conversation-mainline">
                  <span class="conversation-name">{{ row.visitor_name || '匿名访客' }}</span>
                  <el-tag :type="statusType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
                </div>
                <div class="conversation-subline">
                  <span>{{ row.summary || '等待进一步消息' }}</span>
                  <span>{{ row.message_count }} 条消息</span>
                </div>
              </div>
              <div class="conversation-time">{{ formatTime(row.created_at) }}</div>
            </div>
            <el-empty v-if="!recentConversations.length && !loading" description="暂无会话数据" :image-size="56" />
          </div>
        </div>
      </el-col>

      <el-col :span="9">
        <div class="glass-card panel-block">
          <div class="panel-header">
            <div>
              <div class="section-title">处理优先队列</div>
              <div class="section-subtitle">聚焦高优先级待办工单</div>
            </div>
            <el-button text type="primary" @click="$router.push('/tickets')">查看全部</el-button>
          </div>
          <div class="ticket-stack" v-loading="loading">
            <div v-for="row in recentTickets" :key="row.id" class="ticket-row" @click="$router.push(`/tickets/${row.id}`)">
              <div class="ticket-head">
                <span class="ticket-no">{{ row.ticket_number }}</span>
                <span :class="'priority-badge ' + row.priority">{{ priorityLabel(row.priority) }}</span>
              </div>
              <div class="ticket-title">{{ row.title }}</div>
              <div class="ticket-foot">
                <span>{{ row.status }}</span>
                <span>{{ formatTime(row.created_at) }}</span>
              </div>
            </div>
            <el-empty v-if="!recentTickets.length && !loading" description="暂无待处理工单" :image-size="56" />
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useUserStore } from '@/stores/user'
import { analyticsApi, chatApi, ticketApi } from '@/api/modules'
import dayjs from 'dayjs'

const userStore = useUserStore()
const loading = ref(false)
const overview = ref({})
const recentConversations = ref([])
const recentTickets = ref([])

const statsCards = computed(() => [
  { label: '总会话数', value: overview.value.total_conversations || 0, foot: '跨渠道接入总量' },
  { label: 'AI解决率', value: (overview.value.ai_resolve_rate || 0) + '%', foot: '无需人工接管的会话占比' },
  { label: '待处理工单', value: overview.value.open_tickets || 0, foot: '当前仍在跟进的工单数量' },
  { label: '满意度', value: (overview.value.satisfaction_rate || 0) + '%', foot: '来自用户反馈的即时感知' },
])

const statusType = (s) => ({ active: 'primary', waiting_human: 'warning', closed: 'info' }[s] || 'info')
const statusLabel = (s) => ({ active: '进行中', waiting_human: '待人工', transferred: '已转接', closed: '已关闭' }[s] || s)
const priorityLabel = (p) => ({ urgent: '紧急', high: '高', medium: '中', low: '低' }[p] || p)
const formatTime = (t) => t ? dayjs(t).format('MM-DD HH:mm') : ''

onMounted(async () => {
  loading.value = true
  try {
    const [ov, convs, tks] = await Promise.all([
      analyticsApi.overview({ days: 30 }),
      chatApi.listConversations({ page: 1, page_size: 5 }),
      ticketApi.list({ page: 1, page_size: 5, status: 'open' }),
    ])
    overview.value = ov
    recentConversations.value = convs.items || []
    recentTickets.value = tks.items || []
  } catch { /* handled */ }
  loading.value = false
})
</script>

<style scoped>
.cockpit-page {
  color: var(--text-primary);
}

.hero-panel {
  display: grid;
  grid-template-columns: 1.4fr 0.9fr;
  gap: 24px;
  padding: 30px;
  margin-bottom: 20px;
}

.hero-kicker {
  display: inline-flex;
  margin-bottom: 14px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(99, 230, 255, 0.12);
  color: var(--brand-cyan);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.hero-copy h2 {
  max-width: 720px;
  margin-bottom: 14px;
  font-size: 36px;
  line-height: 1.18;
}

.hero-copy p {
  max-width: 680px;
  color: var(--text-secondary);
  line-height: 1.8;
  font-size: 15px;
}

.hero-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

.hero-radar {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.radar-shell {
  position: relative;
  width: 230px;
  height: 230px;
  border-radius: 50%;
  border: 1px solid rgba(99, 230, 255, 0.18);
  background:
    radial-gradient(circle at center, rgba(99, 230, 255, 0.14), rgba(6, 19, 31, 0.04) 52%, transparent 72%);
  overflow: hidden;
}

.radar-core,
.radar-ring {
  position: absolute;
  inset: 50%;
  transform: translate(-50%, -50%);
  border-radius: 50%;
}

.radar-core {
  width: 14px;
  height: 14px;
  background: var(--brand-cyan);
  box-shadow: 0 0 20px rgba(99, 230, 255, 0.8);
}

.radar-ring {
  border: 1px solid rgba(99, 230, 255, 0.18);
}

.ring-a { width: 72px; height: 72px; }
.ring-b { width: 132px; height: 132px; }
.ring-c { width: 192px; height: 192px; }

.radar-scan {
  position: absolute;
  inset: -18%;
  background: conic-gradient(from 180deg, transparent 0deg, transparent 310deg, rgba(108, 247, 197, 0.38) 355deg, transparent 360deg);
  animation: radar-spin 5.5s linear infinite;
}

.hero-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  width: 100%;
}

.metric-chip {
  padding: 14px 16px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(148, 163, 184, 0.14);
}

.metric-chip span {
  display: block;
  color: var(--text-secondary);
  font-size: 12px;
  margin-bottom: 6px;
}

.metric-chip strong {
  color: #f5fbff;
  font-size: 26px;
  letter-spacing: -0.04em;
}

.hero-stats {
  margin-bottom: 20px;
}

.stat-panel {
  min-height: 160px;
}

.stat-topline {
  font-size: 12px;
  color: #6e8198;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.stat-foot {
  margin-top: 12px;
  color: #61758c;
  line-height: 1.6;
  font-size: 13px;
}

.dashboard-grid {
  margin-bottom: 8px;
}

.panel-block {
  padding: 22px;
  min-height: 100%;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.conversation-stack,
.ticket-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.conversation-row,
.ticket-row {
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 18px;
  transition: transform .2s ease, border-color .2s ease, background .2s ease;
  cursor: pointer;
}

.conversation-row:hover,
.ticket-row:hover {
  transform: translateY(-2px);
  border-color: rgba(99, 230, 255, 0.28);
  background: rgba(255, 255, 255, 0.08);
}

.conversation-row {
  display: grid;
  grid-template-columns: 44px 1fr auto;
  gap: 14px;
  padding: 14px;
  align-items: center;
}

.conversation-avatar {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #6cf7c5, #63e6ff);
  color: #052032;
  font-weight: 800;
}

.conversation-mainline,
.conversation-subline,
.ticket-head,
.ticket-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.conversation-name,
.ticket-title {
  color: #f3f8ff;
  font-weight: 700;
}

.conversation-subline,
.ticket-foot,
.conversation-time,
.ticket-no {
  color: var(--text-secondary);
  font-size: 12px;
}

.ticket-row {
  padding: 14px 16px;
}

.ticket-title {
  margin: 10px 0;
  line-height: 1.5;
}

@keyframes radar-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
