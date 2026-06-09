<template>
  <div class="page-container">
    <section class="hero-banner">
      <div>
        <h2>系统状态</h2>
        <p class="page-subtitle">统一查看当前租户的运行态、模型配置、任务积压、通知失败和基础交付配置。</p>
      </div>
      <div class="toolbar-group">
        <el-button @click="loadStatus" :loading="loading">刷新状态</el-button>
      </div>
    </section>

    <el-row :gutter="16">
      <el-col :span="6"><div class="status-card"><span>任务总数</span><strong>{{ status?.total_jobs || 0 }}</strong></div></el-col>
      <el-col :span="6"><div class="status-card warning"><span>运行中任务</span><strong>{{ status?.running_jobs || 0 }}</strong></div></el-col>
      <el-col :span="6"><div class="status-card danger"><span>失败任务</span><strong>{{ status?.failed_jobs || 0 }}</strong></div></el-col>
      <el-col :span="6"><div class="status-card info"><span>待审批草稿</span><strong>{{ status?.waiting_review_runs || 0 }}</strong></div></el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :span="12">
        <el-card class="panel-surface" v-loading="loading">
          <template #header><span>运行配置</span></template>
          <el-descriptions :column="1" size="small" border v-if="status">
            <el-descriptions-item label="应用">{{ status.app_name }} v{{ status.app_version }}</el-descriptions-item>
            <el-descriptions-item label="Debug">{{ status.debug ? '开启' : '关闭' }}</el-descriptions-item>
            <el-descriptions-item label="Schema 模式">{{ status.schema_management_mode }}</el-descriptions-item>
            <el-descriptions-item label="当前 Revision">{{ status.current_revision || '-' }}</el-descriptions-item>
            <el-descriptions-item label="create_all">{{ status.create_all_active ? '启用中' : '已关闭' }}</el-descriptions-item>
            <el-descriptions-item label="存储后端">{{ status.storage_backend }}</el-descriptions-item>
            <el-descriptions-item label="MinIO 配置">{{ status.minio_configured ? '已配置' : '未配置' }}</el-descriptions-item>
            <el-descriptions-item label="LLM 模型">{{ status.llm_model }}</el-descriptions-item>
            <el-descriptions-item label="Embedding 模型">{{ status.embedding_model }}</el-descriptions-item>
            <el-descriptions-item label="LLM Base URL">{{ status.llm_base_url }}</el-descriptions-item>
            <el-descriptions-item label="Celery 配置">{{ status.celery_configured ? '已配置' : '未配置' }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card class="panel-surface" v-loading="loading">
          <template #header><span>调度与通知</span></template>
          <el-descriptions :column="1" size="small" border v-if="status">
            <el-descriptions-item label="SLA 自动扫描">{{ status.sla_auto_scan_enabled ? '开启' : '关闭' }}</el-descriptions-item>
            <el-descriptions-item label="扫描间隔">{{ status.sla_auto_scan_interval_seconds }} 秒</el-descriptions-item>
            <el-descriptions-item label="待人工接管">{{ status.waiting_human_runs }}</el-descriptions-item>
            <el-descriptions-item label="待审批草稿">{{ status.waiting_review_runs }}</el-descriptions-item>
            <el-descriptions-item label="通知渠道">{{ status.notification_channel_count }}</el-descriptions-item>
            <el-descriptions-item label="启用渠道">{{ status.enabled_notification_channels }}</el-descriptions-item>
            <el-descriptions-item label="24h 通知失败">{{ status.notification_failures_24h }}</el-descriptions-item>
            <el-descriptions-item label="待执行任务">{{ status.pending_jobs }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>
    </el-row>

    <el-card class="panel-surface" style="margin-top:16px" v-loading="loading">
      <template #header><span>最近失败记录</span></template>
      <el-table class="dashboard-table" :data="status?.recent_failures || []" empty-text="暂无失败记录">
        <el-table-column prop="source" label="来源" width="120" />
        <el-table-column prop="title" label="标题" min-width="220" />
        <el-table-column prop="error_message" label="错误信息" show-overflow-tooltip />
        <el-table-column prop="created_at" label="时间" width="180">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import dayjs from 'dayjs'
import { tenantApi } from '@/api/modules'

const loading = ref(false)
const status = ref(null)
const formatTime = (value) => value ? dayjs(value).format('MM-DD HH:mm:ss') : '-'

async function loadStatus() {
  loading.value = true
  try {
    status.value = await tenantApi.getRuntimeStatus()
  } finally {
    loading.value = false
  }
}

onMounted(loadStatus)
</script>

<style scoped>
.status-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px 20px;
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(248, 251, 255, 0.94), rgba(228, 238, 249, 0.82));
  border: 1px solid rgba(255, 255, 255, 0.34);
  box-shadow: 0 18px 34px rgba(5, 15, 25, 0.12);
}

.status-card span {
  color: #617892;
  font-size: 12px;
}

.status-card strong {
  color: #10253d;
  font-size: 28px;
}

.status-card.warning strong { color: #fbbf24; }
.status-card.danger strong { color: #fb7185; }
.status-card.info strong { color: #67e8f9; }

:deep(.el-card__body) {
  color: #dceaf7;
}

:deep(.dashboard-table .el-table__empty-text) {
  color: #7e95ad;
}
</style>
