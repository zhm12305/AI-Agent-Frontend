<template>
  <div class="page-container">
    <div class="hero-banner">
      <div>
        <h2>知识库管理</h2>
        <p class="page-subtitle">组织产品文档、FAQ 与网页资料，构建更稳定的知识检索和回答依据。</p>
        <div class="hero-chip-row">
          <div class="hero-chip">知识库总数：{{ knowledgeBases.length }}</div>
          <div class="hero-chip">总文档：{{ totalDocs }}</div>
          <div class="hero-chip">总切片：{{ totalChunks }}</div>
        </div>
      </div>
      <el-button type="primary" @click="showCreate = true" :icon="Plus">新建知识库</el-button>
    </div>

    <el-row :gutter="16" v-loading="loading">
      <el-col :span="8" v-for="kb in knowledgeBases" :key="kb.id" style="margin-bottom:16px">
        <el-card shadow="hover" class="kb-card glow-grid-card" @click="$router.push(`/knowledge/${kb.id}`)">
          <div class="kb-icon">
            <el-icon :size="36" color="#4F46E5"><Collection /></el-icon>
          </div>
          <h3>{{ kb.name }}</h3>
          <p class="kb-desc">{{ kb.description || '暂无描述' }}</p>
          <div class="kb-meta">
            <el-tag v-if="kb.category" size="small">{{ kb.category }}</el-tag>
            <span>{{ kb.doc_count }} 文档 / {{ kb.chunk_count }} 片段</span>
          </div>
          <div class="kb-time">创建于 {{ formatTime(kb.created_at) }}</div>
        </el-card>
      </el-col>
      <el-col :span="8" v-if="!loading && knowledgeBases.length === 0">
        <el-empty description="暂无知识库，点击上方按钮创建" />
      </el-col>
    </el-row>

    <!-- Create Dialog -->
    <el-dialog v-model="showCreate" title="新建知识库" width="480px">
      <el-form :model="createForm" label-position="top">
        <el-form-item label="知识库名称" required>
          <el-input v-model="createForm.name" placeholder="例: 产品FAQ" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="createForm.description" type="textarea" rows="3" placeholder="知识库用途描述" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="createForm.category" placeholder="选择分类" clearable>
            <el-option label="常见问题" value="faq" />
            <el-option label="产品文档" value="product" />
            <el-option label="政策规范" value="policy" />
            <el-option label="技术文档" value="technical" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreate = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { knowledgeApi } from '@/api/modules'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import dayjs from 'dayjs'

const loading = ref(false)
const creating = ref(false)
const showCreate = ref(false)
const knowledgeBases = ref([])
const createForm = reactive({ name: '', description: '', category: '' })
const formatTime = (t) => t ? dayjs(t).format('YYYY-MM-DD') : ''
const totalDocs = computed(() => knowledgeBases.value.reduce((sum, item) => sum + (item.doc_count || 0), 0))
const totalChunks = computed(() => knowledgeBases.value.reduce((sum, item) => sum + (item.chunk_count || 0), 0))

async function loadKBs() {
  loading.value = true
  try { knowledgeBases.value = await knowledgeApi.list() } catch { /* handled */ }
  loading.value = false
}

async function handleCreate() {
  if (!createForm.name) return ElMessage.warning('请输入名称')
  creating.value = true
  try {
    await knowledgeApi.create(createForm)
    ElMessage.success('创建成功')
    showCreate.value = false
    createForm.name = ''; createForm.description = ''; createForm.category = ''
    await loadKBs()
  } catch { /* handled */ }
  creating.value = false
}

onMounted(loadKBs)
</script>

<style scoped lang="scss">
.kb-card {
  cursor: pointer;
  transition: transform 0.2s;
  background: transparent;
  &:hover { transform: translateY(-4px); }
  .kb-icon { margin-bottom: 12px; }
  h3 { font-size: 18px; margin-bottom: 8px; color: #f3f8ff; }
  .kb-desc { font-size: 13px; color: #97aec6; margin-bottom: 12px; min-height: 36px;
    overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .kb-meta { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #a9bfd5; margin-bottom: 8px; }
  .kb-time { font-size: 12px; color: #7f97b1; }
}
</style>
