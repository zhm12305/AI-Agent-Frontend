<template>
  <div class="eval-dataset-detail">
    <div class="page-header">
      <div>
        <el-button text @click="$router.push('/evaluation')"><el-icon><ArrowLeft /></el-icon> 返回</el-button>
        <h2 v-if="dataset">{{ dataset.name }}</h2>
        <p v-if="dataset">{{ dataset.description || '暂无描述' }} | 共 {{ dataset.item_count }} 条测试项</p>
      </div>
    </div>

    <el-tabs v-model="activeTab">
      <!-- 测试项管理 -->
      <el-tab-pane label="测试项" name="items">
        <div class="toolbar">
          <el-button type="primary" size="small" @click="showAddItem = true">添加测试项</el-button>
          <el-button size="small" @click="showBatchImport = true">批量导入</el-button>
        </div>
        <el-table :data="items" v-loading="loadingItems" stripe max-height="500">
          <el-table-column type="index" width="50" />
          <el-table-column prop="question" label="问题" min-width="300" show-overflow-tooltip />
          <el-table-column prop="expected_answer" label="期望答案" min-width="300" show-overflow-tooltip />
          <el-table-column label="期望命中KB" width="120" align="center">
            <template #default="{ row }">
              <el-tag :type="row.expected_kb_hit ? 'success' : 'info'" size="small">{{ row.expected_kb_hit ? '是' : '否' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="tags" label="标签" width="150" show-overflow-tooltip />
        </el-table>
      </el-tab-pane>

      <!-- 评测运行 -->
      <el-tab-pane label="评测运行" name="runs">
        <div class="toolbar">
          <el-button type="primary" size="small" @click="showStartRun = true">发起评测</el-button>
          <el-button size="small" @click="showCompare = true" :disabled="runs.length < 2">对比评测</el-button>
        </div>
        <el-table :data="runs" v-loading="loadingRuns" stripe>
          <el-table-column prop="name" label="运行名称" min-width="180" />
          <el-table-column prop="model_used" label="模型" width="150" />
          <el-table-column label="基线" width="90" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.is_baseline" type="success" size="small">基线</el-tag>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="回归门禁" width="110" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.regression_flag === true" type="danger" size="small">退化</el-tag>
              <el-tag v-else-if="row.regression_flag === false" type="success" size="small">通过</el-tag>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="statusType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="任务" width="120" align="center">
            <template #default="{ row }">
              <el-tag :type="jobStatusType(row.job_status)" size="small">{{ jobStatusLabel(row.job_status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="进度" width="120" align="center">
            <template #default="{ row }">{{ row.completed_items }} / {{ row.total_items }}</template>
          </el-table-column>
          <el-table-column label="KB命中率" width="100" align="center">
            <template #default="{ row }">{{ row.kb_hit_rate != null ? (row.kb_hit_rate * 100).toFixed(1) + '%' : '-' }}</template>
          </el-table-column>
          <el-table-column label="平均相似度" width="110" align="center">
            <template #default="{ row }">{{ row.avg_similarity != null ? row.avg_similarity.toFixed(4) : '-' }}</template>
          </el-table-column>
          <el-table-column label="平均延迟" width="100" align="center">
            <template #default="{ row }">{{ row.avg_latency_ms != null ? row.avg_latency_ms + 'ms' : '-' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button size="small" type="primary" link @click="viewRunDetail(row)">详情</el-button>
              <el-button v-if="row.status === 'completed' && !row.is_baseline" size="small" type="success" link @click="setBaseline(row)">设为基线</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 运行详情 -->
      <el-tab-pane v-if="currentRunDetail" :label="`结果: ${currentRunDetail.name}`" name="detail">
        <el-descriptions :column="4" border size="small" class="run-summary">
          <el-descriptions-item label="模型">{{ currentRunDetail.model_used }}</el-descriptions-item>
          <el-descriptions-item label="基线状态">{{ currentRunDetail.is_baseline ? '当前基线' : (currentRunDetail.baseline_run_id ? '基于基线运行' : '-') }}</el-descriptions-item>
          <el-descriptions-item label="回归结果">
            <el-tag v-if="currentRunDetail.regression_flag === true" type="danger" size="small">退化</el-tag>
            <el-tag v-else-if="currentRunDetail.regression_flag === false" type="success" size="small">通过</el-tag>
            <span v-else>-</span>
          </el-descriptions-item>
          <el-descriptions-item label="KB命中率">{{ currentRunDetail.kb_hit_rate != null ? (currentRunDetail.kb_hit_rate * 100).toFixed(1) + '%' : '-' }}</el-descriptions-item>
          <el-descriptions-item label="平均相似度">{{ currentRunDetail.avg_similarity?.toFixed(4) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="平均延迟">{{ currentRunDetail.avg_latency_ms || '-' }}ms</el-descriptions-item>
        </el-descriptions>
        <el-alert
          v-if="currentRunDetail.regression_summary"
          style="margin-top:16px"
          type="info"
          :closable="false"
          :title="regressionSummaryText(currentRunDetail.regression_summary)"
        />
        <el-table :data="currentRunDetail.results" stripe max-height="500" style="margin-top:16px">
          <el-table-column type="index" width="50" />
          <el-table-column prop="question" label="问题" min-width="200" show-overflow-tooltip />
          <el-table-column prop="expected_answer" label="期望答案" min-width="200" show-overflow-tooltip />
          <el-table-column prop="actual_answer" label="AI回答" min-width="250" show-overflow-tooltip />
          <el-table-column label="相似度" width="90" align="center">
            <template #default="{ row }">
              <span :style="{ color: (row.similarity_score || 0) >= 0.7 ? '#10b981' : '#ef4444' }">
                {{ row.similarity_score?.toFixed(3) || '-' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="KB命中" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="row.kb_hit ? 'success' : 'danger'" size="small">{{ row.kb_hit ? '是' : '否' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="latency_ms" label="延迟" width="80" align="center">
            <template #default="{ row }">{{ row.latency_ms }}ms</template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <!-- 添加测试项对话框 -->
    <el-dialog v-model="showAddItem" title="添加测试项" width="600px">
      <el-form :model="itemForm" label-width="100px">
        <el-form-item label="问题" required>
          <el-input v-model="itemForm.question" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="期望答案">
          <el-input v-model="itemForm.expected_answer" type="textarea" :rows="3" placeholder="用于计算相似度评分（可选）" />
        </el-form-item>
        <el-form-item label="期望命中KB">
          <el-switch v-model="itemForm.expected_kb_hit" />
        </el-form-item>
        <el-form-item label="标签">
          <el-input v-model="itemForm.tags" placeholder="逗号分隔，如: 售后,退款" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddItem = false">取消</el-button>
        <el-button type="primary" @click="handleAddItem">添加</el-button>
      </template>
    </el-dialog>

    <!-- 批量导入对话框 -->
    <el-dialog v-model="showBatchImport" title="批量导入测试项" width="700px">
      <p style="margin-bottom:12px;color:#6b7280;font-size:13px">请输入JSON数组格式，每项包含 question（必填）、expected_answer、expected_kb_hit、tags 字段</p>
      <el-input v-model="batchJson" type="textarea" :rows="12" placeholder='[{"question":"如何退款？","expected_answer":"..."}]' />
      <template #footer>
        <el-button @click="showBatchImport = false">取消</el-button>
        <el-button type="primary" @click="handleBatchImport" :loading="importing">导入</el-button>
      </template>
    </el-dialog>

    <!-- 发起评测对话框 -->
    <el-dialog v-model="showStartRun" title="发起评测" width="500px">
      <el-form :model="runForm" label-width="100px">
        <el-form-item label="运行名称" required>
          <el-input v-model="runForm.name" placeholder="如: GPT-4o 对比测试" />
        </el-form-item>
        <el-form-item label="模型">
          <el-input v-model="runForm.model_used" placeholder="留空使用默认模型" />
        </el-form-item>
        <el-form-item label="Prompt模板">
          <el-input v-model="runForm.prompt_template" type="textarea" :rows="4" placeholder="可选，使用 {question} 和 {context} 占位符" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showStartRun = false">取消</el-button>
        <el-button type="primary" @click="handleStartRun" :loading="startingRun">开始评测</el-button>
      </template>
    </el-dialog>

    <!-- 对比评测对话框 -->
    <el-dialog v-model="showCompare" title="对比两次评测" width="500px">
      <el-form label-width="80px">
        <el-form-item label="运行A">
          <el-select v-model="compareForm.run_id_a" placeholder="选择运行" style="width:100%">
            <el-option v-for="r in completedRuns" :key="r.id" :label="`${r.name} (${r.model_used})`" :value="r.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="运行B">
          <el-select v-model="compareForm.run_id_b" placeholder="选择运行" style="width:100%">
            <el-option v-for="r in completedRuns" :key="r.id" :label="`${r.name} (${r.model_used})`" :value="r.id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCompare = false">取消</el-button>
        <el-button type="primary" @click="handleCompare" :loading="comparing">对比</el-button>
      </template>
    </el-dialog>

    <!-- 对比结果对话框 -->
    <el-dialog v-model="showCompareResult" title="评测对比结果" width="95%" top="5vh">
      <div v-if="compareResult" style="margin-bottom:16px;display:flex;gap:20px">
        <el-card shadow="never" style="flex:1">
          <h4>运行A: {{ compareResult.run_a.name }} ({{ compareResult.run_a.model_used }})</h4>
          <p>KB命中率: {{ (compareResult.run_a.kb_hit_rate * 100).toFixed(1) }}% | 平均相似度: {{ compareResult.run_a.avg_similarity?.toFixed(4) }}</p>
        </el-card>
        <el-card shadow="never" style="flex:1">
          <h4>运行B: {{ compareResult.run_b.name }} ({{ compareResult.run_b.model_used }})</h4>
          <p>KB命中率: {{ (compareResult.run_b.kb_hit_rate * 100).toFixed(1) }}% | 平均相似度: {{ compareResult.run_b.avg_similarity?.toFixed(4) }}</p>
        </el-card>
      </div>
      <el-table v-if="compareResult" :data="compareResult.items" stripe max-height="500">
        <el-table-column prop="question" label="问题" min-width="200" show-overflow-tooltip />
        <el-table-column prop="answer_a" label="回答A" min-width="200" show-overflow-tooltip />
        <el-table-column prop="answer_b" label="回答B" min-width="200" show-overflow-tooltip />
        <el-table-column label="评分A" width="80" align="center">
          <template #default="{ row }">{{ row.score_a?.toFixed(3) || '-' }}</template>
        </el-table-column>
        <el-table-column label="评分B" width="80" align="center">
          <template #default="{ row }">{{ row.score_b?.toFixed(3) || '-' }}</template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { evaluationApi } from '@/api/modules'
import { ElMessage } from 'element-plus'

const route = useRoute()
const datasetId = route.params.datasetId

const dataset = ref(null)
const items = ref([])
const runs = ref([])
const loadingItems = ref(false)
const loadingRuns = ref(false)
const activeTab = ref('items')

const showAddItem = ref(false)
const showBatchImport = ref(false)
const showStartRun = ref(false)
const showCompare = ref(false)
const showCompareResult = ref(false)
const importing = ref(false)
const startingRun = ref(false)
const comparing = ref(false)

const itemForm = ref({ question: '', expected_answer: '', expected_kb_hit: true, tags: '' })
const batchJson = ref('')
const runForm = ref({ name: '', model_used: '', prompt_template: '' })
const compareForm = ref({ run_id_a: '', run_id_b: '' })
const compareResult = ref(null)
const currentRunDetail = ref(null)
let runPollTimer = null

const completedRuns = computed(() => runs.value.filter(r => r.status === 'completed'))
const hasActiveRuns = computed(() => runs.value.some(r => ['pending', 'running'].includes(r.status) || ['pending', 'running'].includes(r.job_status)))

function statusType(s) {
  return { pending: 'info', running: 'warning', completed: 'success', failed: 'danger' }[s] || 'info'
}
function statusLabel(s) {
  return { pending: '等待中', running: '运行中', completed: '已完成', failed: '失败' }[s] || s
}
function jobStatusType(s) {
  return { pending: 'info', running: 'warning', completed: 'success', failed: 'danger' }[s] || 'info'
}
function jobStatusLabel(s) {
  return { pending: '排队中', running: '执行中', completed: '已完成', failed: '失败' }[s] || (s || '-')
}

async function loadDataset() {
  dataset.value = await evaluationApi.getDataset(datasetId)
}

async function loadItems() {
  loadingItems.value = true
  try {
    items.value = await evaluationApi.listItems(datasetId)
  } finally {
    loadingItems.value = false
  }
}

async function loadRuns() {
  loadingRuns.value = true
  try {
    runs.value = await evaluationApi.listRuns(datasetId)
    syncRunPolling()
  } finally {
    loadingRuns.value = false
  }
}

function syncRunPolling() {
  if (hasActiveRuns.value && !runPollTimer) {
    runPollTimer = window.setInterval(() => {
      loadRuns()
    }, 5000)
    return
  }
  if (!hasActiveRuns.value && runPollTimer) {
    window.clearInterval(runPollTimer)
    runPollTimer = null
  }
}

async function handleAddItem() {
  if (!itemForm.value.question.trim()) return ElMessage.warning('请输入问题')
  await evaluationApi.addItem(datasetId, itemForm.value)
  ElMessage.success('已添加')
  showAddItem.value = false
  itemForm.value = { question: '', expected_answer: '', expected_kb_hit: true, tags: '' }
  await Promise.all([loadItems(), loadDataset()])
}

async function handleBatchImport() {
  try {
    const parsed = JSON.parse(batchJson.value)
    if (!Array.isArray(parsed)) throw new Error()
    importing.value = true
    const result = await evaluationApi.batchAddItems(datasetId, { items: parsed })
    ElMessage.success(`成功导入 ${result.imported} 条`)
    showBatchImport.value = false
    batchJson.value = ''
    await Promise.all([loadItems(), loadDataset()])
  } catch {
    ElMessage.error('JSON格式错误，请检查输入')
  } finally {
    importing.value = false
  }
}

async function handleStartRun() {
  if (!runForm.value.name.trim()) return ElMessage.warning('请输入运行名称')
  startingRun.value = true
  try {
    await evaluationApi.createRun(datasetId, {
      name: runForm.value.name,
      model_used: runForm.value.model_used || undefined,
      prompt_template: runForm.value.prompt_template || undefined,
    })
    ElMessage.success('评测已启动，后台执行中')
    showStartRun.value = false
    runForm.value = { name: '', model_used: '', prompt_template: '' }
    await loadRuns()
  } finally {
    startingRun.value = false
  }
}

async function setBaseline(run) {
  await evaluationApi.setBaseline(run.id)
  ElMessage.success('已设为回归基线')
  await loadRuns()
  if (currentRunDetail.value?.id === run.id) {
    await viewRunDetail(run)
  }
}

async function viewRunDetail(run) {
  currentRunDetail.value = await evaluationApi.getRunDetail(run.id)
  activeTab.value = 'detail'
}

function regressionSummaryText(summary) {
  try {
    const parsed = JSON.parse(summary)
    const checks = parsed.checks || []
    if (!checks.length) return '当前运行暂无可比较的回归指标。'
    const failed = checks.filter(item => item.breached).map(item => item.metric)
    if (!failed.length) {
      return `回归门禁通过，基线运行：${parsed.baseline_name || parsed.baseline_run_id || '-'}`
    }
    return `回归门禁判定为退化，基线运行：${parsed.baseline_name || parsed.baseline_run_id || '-'}；异常指标：${failed.join('、')}`
  } catch {
    return summary
  }
}

async function handleCompare() {
  if (!compareForm.value.run_id_a || !compareForm.value.run_id_b) return ElMessage.warning('请选择两次运行')
  comparing.value = true
  try {
    compareResult.value = await evaluationApi.compareRuns(compareForm.value)
    showCompare.value = false
    showCompareResult.value = true
  } finally {
    comparing.value = false
  }
}

onMounted(() => {
  loadDataset()
  loadItems()
  loadRuns()
})

onBeforeUnmount(() => {
  if (runPollTimer) {
    window.clearInterval(runPollTimer)
    runPollTimer = null
  }
})
</script>

<style scoped lang="scss">
.eval-dataset-detail { padding: 4px; }
.page-header {
  margin-bottom: 20px;
  h2 { margin: 4px 0; }
  p { color: #6b7280; margin: 0; font-size: 14px; }
}
.toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
  gap: 8px;
}
.run-summary { margin-top: 8px; }
</style>
