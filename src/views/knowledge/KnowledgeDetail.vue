<template>
  <div class="page-container">
    <section class="hero-banner glass-card knowledge-hero">
      <div class="knowledge-hero-copy">
        <el-button :icon="ArrowLeft" text @click="$router.push('/knowledge')" />
        <div>
          <h2>{{ kb?.name || '知识库详情' }}</h2>
          <p class="page-subtitle">统一查看知识库资产、索引状态、文档任务和访问入口，形成企业级知识运营台。</p>
        </div>
        <el-tag v-if="kb?.category" size="small">{{ kb.category }}</el-tag>
      </div>
      <div class="hero-chip-row">
        <div class="hero-chip">
          <span>文档数量</span>
          <strong>{{ kb?.doc_count || 0 }}</strong>
        </div>
        <div class="hero-chip">
          <span>切片总数</span>
          <strong>{{ kb?.chunk_count || 0 }}</strong>
        </div>
        <div class="hero-chip">
          <span>活动任务</span>
          <strong>{{ hasActiveJobs ? '进行中' : '稳定' }}</strong>
        </div>
      </div>
      <div class="toolbar-group knowledge-actions">
        <el-button @click="showUrlImport = true" :icon="Link">网页导入</el-button>
        <el-upload :before-upload="handleUpload" :show-file-list="false" accept=".pdf,.docx,.txt,.md">
          <el-button type="primary" :icon="Upload" :loading="uploading">上传文档</el-button>
        </el-upload>
        <el-popconfirm title="确定要重建索引吗？" @confirm="handleRebuild">
          <template #reference>
            <el-button :icon="Refresh" :loading="rebuilding">重建索引</el-button>
          </template>
        </el-popconfirm>
      </div>
    </section>

    <el-card v-if="kb" class="panel-surface knowledge-metric-card">
      <el-descriptions :column="4" size="small">
        <el-descriptions-item label="描述">{{ kb.description || '-' }}</el-descriptions-item>
        <el-descriptions-item label="文档数">{{ kb.doc_count }}</el-descriptions-item>
        <el-descriptions-item label="片段数">{{ kb.chunk_count }}</el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ formatTime(kb.updated_at) }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <el-card v-if="latestRebuildJob" class="panel-surface knowledge-metric-card">
      <template #header><span>索引任务</span></template>
      <el-descriptions :column="4" size="small">
        <el-descriptions-item label="任务状态">
          <el-tag :type="jobStatusType(latestRebuildJob.status)" size="small">{{ jobStatusLabel(latestRebuildJob.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="开始时间">{{ formatTime(latestRebuildJob.started_at) || '-' }}</el-descriptions-item>
        <el-descriptions-item label="结束时间">{{ formatTime(latestRebuildJob.finished_at) || '-' }}</el-descriptions-item>
        <el-descriptions-item label="失败原因">{{ latestRebuildJob.error_message || '-' }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <el-card class="panel-surface">
      <template #header><span>文档列表</span></template>
      <el-table :data="documents" v-loading="loading" empty-text="暂无文档" class="dashboard-table">
        <el-table-column prop="name" label="文档名称" show-overflow-tooltip />
        <el-table-column prop="file_type" label="类型" width="80">
          <template #default="{ row }">
            <el-tag size="small" :type="row.file_type === 'url' ? 'warning' : ''">{{ row.file_type.toUpperCase() }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="storage_type" label="存储" width="110">
          <template #default="{ row }">
            <el-tag size="small" :type="row.storage_type === 's3' ? 'success' : row.storage_type === 'url' ? 'warning' : 'info'">
              {{ storageLabel(row.storage_type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="file_size" label="大小" width="100">
          <template #default="{ row }">{{ row.file_size ? (row.file_size / 1024).toFixed(1) + ' KB' : '-' }}</template>
        </el-table-column>
        <el-table-column prop="chunk_count" label="片段数" width="80" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'completed' ? 'success' : row.status === 'failed' ? 'danger' : 'warning'" size="small">
              {{ { pending: '等待', processing: '处理中', completed: '完成', failed: '失败' }[row.status] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="任务" width="100">
          <template #default="{ row }">
            <el-tag :type="jobStatusType(row.job_status)" size="small">{{ jobStatusLabel(row.job_status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="上传时间" width="160">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="{ row }">
            <el-button text size="small" @click.stop="handleAccess(row)">访问</el-button>
            <el-popconfirm title="确定删除该文档？" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button type="danger" text size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- URL Import Dialog -->
    <el-dialog v-model="showUrlImport" title="从网页导入" width="480px">
      <el-form label-position="top">
        <el-form-item label="网页URL" required>
          <el-input v-model="urlForm.url" placeholder="https://example.com/docs" />
        </el-form-item>
        <el-form-item label="文档名称">
          <el-input v-model="urlForm.name" placeholder="可选，留空自动获取标题" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showUrlImport = false">取消</el-button>
        <el-button type="primary" :loading="importing" @click="handleUrlImport">导入</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { knowledgeApi, jobApi } from '@/api/modules'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Upload, Link, Refresh } from '@element-plus/icons-vue'
import axios from 'axios'
import dayjs from 'dayjs'

const route = useRoute()
const kbId = route.params.id
const kb = ref(null)
const documents = ref([])
const loading = ref(false)
const uploading = ref(false)
const rebuilding = ref(false)
const importing = ref(false)
const showUrlImport = ref(false)
const urlForm = reactive({ url: '', name: '' })
const latestRebuildJob = ref(null)
let pollTimer = null
const formatTime = (t) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : ''

const hasActiveJobs = computed(() => {
  const docProcessing = documents.value.some(doc => ['pending', 'running'].includes(doc.job_status) || ['pending', 'processing'].includes(doc.status))
  const rebuildProcessing = latestRebuildJob.value && ['pending', 'running'].includes(latestRebuildJob.value.status)
  return docProcessing || rebuildProcessing
})

function jobStatusType(status) {
  return { pending: 'info', running: 'warning', completed: 'success', failed: 'danger' }[status] || 'info'
}

function jobStatusLabel(status) {
  return { pending: '排队中', running: '执行中', completed: '已完成', failed: '失败' }[status] || (status || '-')
}

function storageLabel(storageType) {
  return { local: '本地', s3: 'MinIO/S3', url: 'URL' }[storageType] || (storageType || '-')
}

async function loadData() {
  loading.value = true
  try {
    const [kbData, docs, rebuildJobs] = await Promise.all([
      knowledgeApi.get(kbId),
      knowledgeApi.listDocuments(kbId),
      jobApi.listByTarget('knowledge_base', kbId, { limit: 1 }),
    ])
    kb.value = kbData
    documents.value = docs
    latestRebuildJob.value = rebuildJobs[0] || null
    syncPolling()
  } catch { /* handled */ }
  loading.value = false
}

function syncPolling() {
  if (hasActiveJobs.value && !pollTimer) {
    pollTimer = window.setInterval(() => {
      loadData()
    }, 5000)
    return
  }
  if (!hasActiveJobs.value && pollTimer) {
    window.clearInterval(pollTimer)
    pollTimer = null
  }
}

async function handleUpload(file) {
  uploading.value = true
  try {
    await knowledgeApi.uploadDocument(kbId, file)
    ElMessage.success('上传成功，正在处理')
    await loadData()
  } catch { /* handled */ }
  uploading.value = false
  return false
}

async function handleUrlImport() {
  if (!urlForm.url) return ElMessage.warning('请输入URL')
  importing.value = true
  try {
    await knowledgeApi.importUrl(kbId, urlForm)
    ElMessage.success('导入成功')
    showUrlImport.value = false
    urlForm.url = ''; urlForm.name = ''
    await loadData()
  } catch { /* handled */ }
  importing.value = false
}

async function handleDelete(docId) {
  try {
    await knowledgeApi.deleteDocument(kbId, docId)
    ElMessage.success('已删除')
    await loadData()
  } catch { /* handled */ }
}

async function handleRebuild() {
  rebuilding.value = true
  try {
    await knowledgeApi.rebuild(kbId)
    ElMessage.success('索引重建任务已提交')
    await loadData()
  } catch { /* handled */ }
  rebuilding.value = false
}

async function handleAccess(doc) {
  try {
    const access = await knowledgeApi.getDocumentAccess(kbId, doc.id)
    if (access.mode === 'presigned' || doc.file_type === 'url') {
      window.open(access.download_url, '_blank', 'noopener')
      return
    }
    const token = localStorage.getItem('access_token')
    const response = await axios.get(access.download_url, {
      baseURL: '',
      responseType: 'blob',
      timeout: 120000,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    const blobUrl = window.URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = blobUrl
    link.download = doc.name
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(blobUrl)
  } catch {
    // handled
  }
}

onMounted(loadData)

onBeforeUnmount(() => {
  if (pollTimer) {
    window.clearInterval(pollTimer)
    pollTimer = null
  }
})
</script>

<style scoped lang="scss">
.knowledge-hero {
  margin-bottom: 18px;
  align-items: center;
}

.knowledge-hero-copy {
  display: flex;
  align-items: center;
  gap: 12px;
}

.knowledge-actions {
  margin-left: auto;
}

.knowledge-metric-card {
  margin-bottom: 16px;
}

.page-container :deep(.el-descriptions) {
  border-radius: 18px;
  overflow: hidden;
}

.page-container :deep(.el-descriptions__label),
.page-container :deep(.el-descriptions__content) {
  background: linear-gradient(180deg, rgba(249, 252, 255, 0.94), rgba(232, 240, 249, 0.86));
  border-color: rgba(180, 197, 218, 0.22) !important;
  color: #31475f;
}

.page-container :deep(.dashboard-table .cell) {
  color: #3b526a;
  font-weight: 500;
}
</style>
