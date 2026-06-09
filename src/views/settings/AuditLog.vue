<template>
  <div class="page-container">
    <section class="hero-banner glass-card">
      <div>
        <h2>审计日志</h2>
        <p class="page-subtitle">查看团队内关键配置、人工处理与系统治理动作的完整留痕记录。</p>
      </div>
      <div class="hero-chip-row">
        <div class="hero-chip">
          <span>日志条数</span>
          <strong>{{ logs.length }}</strong>
        </div>
        <div class="hero-chip">
          <span>筛选动作</span>
          <strong>{{ filters.action || '全部' }}</strong>
        </div>
        <div class="hero-chip">
          <span>资源类型</span>
          <strong>{{ filters.resource_type || '全部' }}</strong>
        </div>
      </div>
    </section>

    <el-card class="panel-surface">
      <div class="toolbar-shell audit-toolbar">
        <el-select v-model="filters.action" placeholder="动作筛选" clearable @change="loadLogs" style="width:200px">
          <el-option label="团队更新" value="tenant_updated" />
          <el-option label="API Key 创建" value="api_key_created" />
          <el-option label="API Key 删除" value="api_key_deleted" />
          <el-option label="工单创建" value="ticket_created" />
          <el-option label="工单更新" value="ticket_updated" />
          <el-option label="工单备注" value="ticket_comment_added" />
          <el-option label="字段提取" value="ticket_fields_extracted" />
          <el-option label="成员更新" value="user_updated" />
          <el-option label="成员禁用" value="user_deactivated" />
          <el-option label="规则创建" value="rule_created" />
          <el-option label="规则更新" value="rule_updated" />
          <el-option label="规则删除" value="rule_deleted" />
          <el-option label="用户反馈" value="feedback_created" />
          <el-option label="反馈裁定" value="feedback_verdict_updated" />
          <el-option label="评测数据集创建" value="eval_dataset_created" />
          <el-option label="评测数据集删除" value="eval_dataset_deleted" />
          <el-option label="评测运行创建" value="eval_run_created" />
          <el-option label="评测基线设置" value="eval_run_baseline_set" />
          <el-option label="通知渠道变更" value="notification_channel_created" />
          <el-option label="通知规则变更" value="notification_rule_created" />
          <el-option label="SLA 策略变更" value="sla_policy_created" />
          <el-option label="SLA 自动升级" value="sla_ticket_escalated" />
          <el-option label="Agent 恢复" value="agent_run_resumed" />
          <el-option label="Agent 取消" value="agent_run_cancelled" />
        </el-select>
        <el-select v-model="filters.resource_type" placeholder="资源类型" clearable @change="loadLogs" style="width:180px">
          <el-option label="团队" value="tenant" />
          <el-option label="用户" value="user" />
          <el-option label="API Key" value="api_key" />
          <el-option label="工单" value="ticket" />
          <el-option label="工单备注" value="ticket_comment" />
          <el-option label="规则" value="rule" />
          <el-option label="反馈" value="feedback" />
          <el-option label="评测数据集" value="eval_dataset" />
          <el-option label="评测运行" value="eval_run" />
          <el-option label="通知渠道" value="notification_channel" />
          <el-option label="通知规则" value="notification_rule" />
          <el-option label="SLA 策略" value="sla_policy" />
          <el-option label="Agent Run" value="agent_run" />
        </el-select>
        <el-input v-model="filters.actor_keyword" placeholder="操作人关键字" clearable style="width:180px" @keyup.enter="loadLogs" />
        <el-input v-model="filters.resource_keyword" placeholder="资源/详情关键字" clearable style="width:220px" @keyup.enter="loadLogs" />
        <el-date-picker
          v-model="filters.date_range"
          type="datetimerange"
          range-separator="至"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          value-format="YYYY-MM-DDTHH:mm:ss"
          style="width:360px"
          @change="loadLogs"
        />
        <el-button @click="loadLogs">刷新</el-button>
      </div>

      <el-table :data="logs" v-loading="loading" stripe class="dashboard-table">
        <el-table-column prop="created_at" label="时间" width="180">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column prop="actor_name" label="操作人" width="180">
          <template #default="{ row }">
            <div>{{ row.actor_name || '-' }}</div>
            <div style="font-size:12px;color:#6b7280">{{ row.actor_email || '' }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="action" label="动作" width="180" />
        <el-table-column prop="resource_type" label="资源类型" width="140" />
        <el-table-column prop="resource_name" label="资源名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="详情" min-width="260" show-overflow-tooltip>
          <template #default="{ row }">{{ formatDetails(row.details_json) }}</template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { auditApi } from '@/api/modules'

const loading = ref(false)
const logs = ref([])
const filters = reactive({ action: '', resource_type: '', actor_keyword: '', resource_keyword: '', date_range: [] })

function formatTime(value) {
  return value ? new Date(value).toLocaleString('zh-CN') : '-'
}

function formatDetails(details) {
  if (!details) return '-'
  try {
    return JSON.stringify(JSON.parse(details))
  } catch {
    return details
  }
}

async function loadLogs() {
  loading.value = true
  try {
    const params = Object.fromEntries(
      Object.entries({
        action: filters.action,
        resource_type: filters.resource_type,
        actor_keyword: filters.actor_keyword,
        resource_keyword: filters.resource_keyword,
        created_from: filters.date_range?.[0] || '',
        created_to: filters.date_range?.[1] || '',
      }).filter(([, value]) => value)
    )
    logs.value = await auditApi.list(params)
  } catch {
    // handled by interceptor
  }
  loading.value = false
}

onMounted(loadLogs)
</script>

<style scoped lang="scss">
.audit-toolbar {
  margin-bottom: 16px;
  flex-wrap: wrap;
}
</style>
