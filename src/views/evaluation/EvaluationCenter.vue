<template>
  <div class="page-container evaluation-center">
    <section class="hero-banner glass-card">
      <div>
        <div class="hero-label">Evaluation Lab</div>
        <h2>评测中心</h2>
        <p class="page-subtitle">构建标准化评测集，持续观察 Prompt、模型与知识库回答质量，形成稳定的企业回归基线。</p>
      </div>
      <div class="hero-chip-row">
        <div class="hero-chip">
          <span>数据集数</span>
          <strong>{{ datasets.length }}</strong>
        </div>
        <div class="hero-chip">
          <span>测试项总数</span>
          <strong>{{ totalItems }}</strong>
        </div>
        <div class="hero-chip">
          <span>最近更新</span>
          <strong>{{ latestUpdated }}</strong>
        </div>
      </div>
    </section>

    <section class="panel-surface">
      <div class="toolbar-shell">
        <div>
          <h3>评测数据集</h3>
          <p>管理多轮回归样本，快速进入数据集详情查看运行记录、对比结果与任务状态。</p>
        </div>
        <div class="toolbar-group">
          <el-button type="primary" @click="showCreateDialog = true">创建数据集</el-button>
        </div>
      </div>

      <el-table :data="datasets" v-loading="loading" stripe class="dashboard-table">
        <el-table-column prop="name" label="数据集名称" min-width="200" />
        <el-table-column prop="description" label="描述" min-width="250" show-overflow-tooltip />
        <el-table-column prop="item_count" label="测试项数" width="100" align="center" />
        <el-table-column label="创建时间" width="180">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="$router.push(`/evaluation/${row.id}`)">详情</el-button>
            <el-button size="small" type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </section>

    <el-dialog v-model="showCreateDialog" title="创建评测数据集" width="500px" class="control-dialog">
      <el-form :model="createForm" label-width="80px">
        <el-form-item label="名称" required>
          <el-input v-model="createForm.name" placeholder="如: 售后问题评测集" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="createForm.description" type="textarea" :rows="3" placeholder="数据集用途描述" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" @click="handleCreate" :loading="creating">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { evaluationApi } from '@/api/modules'
import { ElMessage, ElMessageBox } from 'element-plus'

const datasets = ref([])
const loading = ref(false)
const showCreateDialog = ref(false)
const creating = ref(false)
const createForm = ref({ name: '', description: '' })

const totalItems = computed(() => datasets.value.reduce((sum, item) => sum + (item.item_count || 0), 0))
const latestUpdated = computed(() => {
  if (!datasets.value.length) return '--'
  const latest = [...datasets.value].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0]
  return formatTime(latest.created_at, true)
})

function formatTime(t, compact = false) {
  if (!t) return '-'
  const date = new Date(t)
  return compact ? date.toLocaleDateString('zh-CN') : date.toLocaleString('zh-CN')
}

async function loadDatasets() {
  loading.value = true
  try {
    datasets.value = await evaluationApi.listDatasets()
  } finally {
    loading.value = false
  }
}

async function handleCreate() {
  if (!createForm.value.name.trim()) return ElMessage.warning('请输入数据集名称')
  creating.value = true
  try {
    await evaluationApi.createDataset(createForm.value)
    ElMessage.success('创建成功')
    showCreateDialog.value = false
    createForm.value = { name: '', description: '' }
    await loadDatasets()
  } finally {
    creating.value = false
  }
}

async function handleDelete(row) {
  await ElMessageBox.confirm(`确定删除数据集「${row.name}」？所有评测项和运行记录将一并删除。`, '确认删除', { type: 'warning' })
  await evaluationApi.deleteDataset(row.id)
  ElMessage.success('已删除')
  await loadDatasets()
}

onMounted(loadDatasets)
</script>

<style scoped lang="scss">
.evaluation-center {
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
  color: rgba(175, 240, 255, 0.9);
  background: rgba(51, 164, 255, 0.12);
  border: 1px solid rgba(103, 188, 255, 0.18);
  margin-bottom: 12px;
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

.evaluation-center :deep(.dashboard-table .cell) {
  color: #3b526a;
  font-weight: 500;
}
</style>
