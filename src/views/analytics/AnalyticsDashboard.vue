<template>
  <div class="page-container analytics-page">
    <section class="analytics-hero glass-card">
      <div>
        <div class="hero-chip">Operations Signal Board</div>
        <h2>把会话、SLA、满意度与未解决问题放进同一张运营视图。</h2>
      </div>
      <el-select v-model="days" @change="loadAll" style="width:160px">
        <el-option label="近7天" :value="7" />
        <el-option label="近30天" :value="30" />
        <el-option label="近90天" :value="90" />
      </el-select>
    </section>

    <el-row :gutter="18" class="overview-grid">
      <el-col :span="3" v-for="stat in overviewCards" :key="stat.label">
        <div class="stat-card metric-panel">
          <div class="metric-label">{{ stat.label }}</div>
          <div class="metric-value" :style="{ color: stat.color }">{{ stat.value }}</div>
          <div class="metric-desc">{{ stat.desc }}</div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="18" class="chart-grid">
      <el-col :span="16">
        <div class="glass-card analytics-panel">
          <div class="panel-head">
            <div>
              <div class="section-title">趋势概览</div>
              <div class="section-subtitle">会话量、工单、SLA 达标与超时趋势</div>
            </div>
          </div>
          <div ref="trendChart" style="height:360px" />
        </div>
      </el-col>

      <el-col :span="8">
        <div class="glass-card analytics-panel">
          <div class="panel-head">
            <div>
              <div class="section-title">热门问题</div>
              <div class="section-subtitle">近期最常见的高频提问</div>
            </div>
          </div>
          <div class="hot-list">
            <div v-for="(q, i) in hotQuestions" :key="i" class="hot-row">
              <div class="hot-rank">{{ i + 1 }}</div>
              <div class="hot-copy">
                <div class="hot-question">{{ q.question }}</div>
                <div class="hot-count">{{ q.count }} 次触发</div>
              </div>
            </div>
            <el-empty v-if="hotQuestions.length === 0" description="暂无数据" :image-size="56" />
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="18" class="cluster-grid">
      <el-col :span="24">
        <div class="glass-card analytics-panel">
          <div class="panel-head">
            <div>
              <div class="section-title">未解决问题聚类</div>
              <div class="section-subtitle">把待人工与未结工单按照主题聚合，帮助快速定位系统性问题</div>
            </div>
          </div>
          <el-row :gutter="14">
            <el-col v-for="cluster in unresolvedClusters" :key="cluster.cluster_key" :span="6">
              <div class="cluster-card">
                <div class="cluster-top">
                  <span class="cluster-title">{{ cluster.cluster_title }}</span>
                  <el-tag size="small" type="danger">{{ cluster.count }}条</el-tag>
                </div>
                <div class="cluster-sample">{{ cluster.sample_question }}</div>
                <div class="cluster-bottom">
                  <span>待人工 {{ cluster.waiting_human_count }}</span>
                  <span>未结工单 {{ cluster.open_ticket_count }}</span>
                </div>
              </div>
            </el-col>
          </el-row>
          <el-empty v-if="unresolvedClusters.length === 0" description="暂无未解决聚类" :image-size="56" />
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="18">
      <el-col :span="12">
        <div class="glass-card analytics-panel">
          <div class="panel-head">
            <div>
              <div class="section-title">客服工作量</div>
              <div class="section-subtitle">按人查看会话与工单承载情况</div>
            </div>
          </div>
          <el-table :data="workloads" size="small" class="dark-table">
            <el-table-column prop="agent_name" label="客服" />
            <el-table-column prop="active_conversations" label="活跃会话" />
            <el-table-column prop="total_tickets" label="总工单" />
            <el-table-column prop="resolved_tickets" label="已解决" />
            <el-table-column label="解决率">
              <template #default="{ row }">
                {{ row.total_tickets ? ((row.resolved_tickets / row.total_tickets) * 100).toFixed(0) + '%' : '-' }}
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-col>

      <el-col :span="12">
        <div class="glass-card analytics-panel">
          <div class="panel-head">
            <div>
              <div class="section-title">满意度分布</div>
              <div class="section-subtitle">来自实时用户反馈的情绪信号</div>
            </div>
          </div>
          <div ref="satisfactionChart" style="height:300px" />
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { analyticsApi } from '@/api/modules'
import * as echarts from 'echarts'

const days = ref(30)
const overview = ref({})
const trends = ref([])
const hotQuestions = ref([])
const unresolvedClusters = ref([])
const workloads = ref([])
const trendChart = ref()
const satisfactionChart = ref()
let trendInstance = null
let satInstance = null

const overviewCards = computed(() => [
  { label: '总会话', value: overview.value.total_conversations || 0, color: '#6cf7c5', desc: '跨渠道接入会话总量' },
  { label: '活跃会话', value: overview.value.active_conversations || 0, color: '#63e6ff', desc: '仍在进行中的会话' },
  { label: 'AI解决率', value: (overview.value.ai_resolve_rate || 0) + '%', color: '#7ca8ff', desc: '直接完成处理的占比' },
  { label: '总工单', value: overview.value.total_tickets || 0, color: '#ffbf69', desc: '累计工单规模' },
  { label: '待处理工单', value: overview.value.open_tickets || 0, color: '#ff7b96', desc: '仍需继续跟进' },
  { label: 'SLA达标率', value: (overview.value.sla_met_rate || 0) + '%', color: '#6cf7c5', desc: '按时完成的比例' },
  { label: '首响达标率', value: (overview.value.first_response_met_rate || 0) + '%', color: '#63e6ff', desc: '首次响应及时性' },
  { label: '满意度', value: (overview.value.satisfaction_rate || 0) + '%', color: '#a786ff', desc: '用户反馈总体印象' },
])

async function loadAll() {
  const [ov, tr, hq, uc, wl] = await Promise.all([
    analyticsApi.overview({ days: days.value }),
    analyticsApi.trends({ days: days.value }),
    analyticsApi.hotQuestions({ limit: 10 }),
    analyticsApi.unresolvedClusters({ days: days.value, limit: 8 }),
    analyticsApi.agentWorkloads(),
  ])
  overview.value = ov
  trends.value = tr
  hotQuestions.value = hq
  unresolvedClusters.value = uc
  workloads.value = wl
  await nextTick()
  renderTrendChart()
  renderSatisfactionChart()
}

function renderTrendChart() {
  if (!trendChart.value) return
  if (!trendInstance) trendInstance = echarts.init(trendChart.value)
  const dates = trends.value.map(t => t.date)
  trendInstance.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { data: ['会话', 'AI解决', '工单创建', 'SLA达标', 'SLA超时', '消息'], textStyle: { color: '#9db3ca' } },
    grid: { left: 44, right: 18, top: 46, bottom: 30 },
    xAxis: { type: 'category', data: dates, axisLine: { lineStyle: { color: 'rgba(157, 179, 202, 0.3)' } }, axisLabel: { color: '#88a2bc' } },
    yAxis: { type: 'value', axisLine: { show: false }, splitLine: { lineStyle: { color: 'rgba(157, 179, 202, 0.12)' } }, axisLabel: { color: '#88a2bc' } },
    series: [
      { name: '会话', type: 'line', data: trends.value.map(t => t.conversations), smooth: true, itemStyle: { color: '#63e6ff' }, areaStyle: { color: 'rgba(99,230,255,0.09)' } },
      { name: 'AI解决', type: 'line', data: trends.value.map(t => t.ai_resolved), smooth: true, itemStyle: { color: '#6cf7c5' } },
      { name: '工单创建', type: 'bar', data: trends.value.map(t => t.tickets_created), itemStyle: { color: '#ffbf69', borderRadius: [8, 8, 0, 0] } },
      { name: 'SLA达标', type: 'bar', data: trends.value.map(t => t.sla_met), itemStyle: { color: '#4f7cff', borderRadius: [8, 8, 0, 0] } },
      { name: 'SLA超时', type: 'bar', data: trends.value.map(t => t.sla_breached), itemStyle: { color: '#ff7b96', borderRadius: [8, 8, 0, 0] } },
      { name: '消息', type: 'line', data: trends.value.map(t => t.messages), smooth: true, lineStyle: { type: 'dashed' }, itemStyle: { color: '#a2b4c6' } },
    ],
  })
}

function renderSatisfactionChart() {
  if (!satisfactionChart.value) return
  if (!satInstance) satInstance = echarts.init(satisfactionChart.value)
  const up = overview.value.thumbs_up_count || 0
  const down = overview.value.thumbs_down_count || 0
  satInstance.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: ['44%', '72%'],
      center: ['50%', '50%'],
      data: [
        { value: up, name: '满意', itemStyle: { color: '#6cf7c5' } },
        { value: down, name: '不满意', itemStyle: { color: '#ff7b96' } },
      ],
      label: { formatter: '{b}: {c} ({d}%)', color: '#dfeaf6' },
      labelLine: { lineStyle: { color: '#8099b4' } },
    }],
  })
}

onMounted(loadAll)
</script>

<style scoped>
.analytics-page {
  color: var(--text-primary);
}

.analytics-hero {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 26px 28px;
  margin-bottom: 20px;
}

.hero-chip {
  display: inline-flex;
  margin-bottom: 14px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(79, 124, 255, 0.16);
  color: #b8cbff;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.analytics-hero h2 {
  max-width: 760px;
  font-size: 32px;
  line-height: 1.22;
}

.overview-grid,
.chart-grid,
.cluster-grid {
  margin-bottom: 20px;
}

.metric-panel {
  min-height: 156px;
}

.metric-label {
  color: #7287a0;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.metric-value {
  margin-top: 12px;
  font-size: 34px;
  font-weight: 800;
  letter-spacing: -0.04em;
}

.metric-desc {
  margin-top: 12px;
  color: #5f748c;
  line-height: 1.6;
  font-size: 13px;
}

.analytics-panel {
  padding: 22px;
  min-height: 100%;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.hot-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.hot-row,
.cluster-card {
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 18px;
}

.hot-row {
  display: grid;
  grid-template-columns: 38px 1fr;
  gap: 12px;
  padding: 14px;
}

.hot-rank {
  width: 38px;
  height: 38px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #63e6ff, #4f7cff);
  color: #071826;
  font-weight: 800;
}

.hot-question {
  color: #eff7ff;
  font-weight: 600;
  line-height: 1.6;
}

.hot-count {
  margin-top: 6px;
  color: var(--text-secondary);
  font-size: 12px;
}

.cluster-card {
  padding: 14px;
  min-height: 156px;
  margin-bottom: 14px;
}

.cluster-top,
.cluster-bottom {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.cluster-title {
  color: #f3f8ff;
  font-weight: 700;
}

.cluster-sample {
  margin: 12px 0;
  color: var(--text-secondary);
  line-height: 1.7;
  font-size: 13px;
}

.cluster-bottom {
  color: #8da5bf;
  font-size: 12px;
}

:deep(.dark-table) {
  --el-table-bg-color: transparent;
  --el-table-tr-bg-color: transparent;
  --el-table-header-bg-color: rgba(255, 255, 255, 0.04);
  --el-table-border-color: rgba(148, 163, 184, 0.12);
  --el-table-text-color: #dbe7f4;
  --el-table-header-text-color: #9cb3ca;
}
</style>
