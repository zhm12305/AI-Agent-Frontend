<template>
  <div class="page-container">
    <section class="hero-banner glass-card">
      <div>
        <h2>团队设置</h2>
        <p class="page-subtitle">集中管理团队基本信息、数据库纳管状态、API Key 和外部嵌入接入配置。</p>
      </div>
      <div class="hero-chip-row">
        <div class="hero-chip">
          <span>API Key</span>
          <strong>{{ apiKeys.length }}</strong>
        </div>
        <div class="hero-chip">
          <span>DB 模式</span>
          <strong>{{ dbStatus?.schema_management_mode || '--' }}</strong>
        </div>
        <div class="hero-chip">
          <span>纳管状态</span>
          <strong>{{ dbStatus?.alembic_version_present ? 'Alembic' : '兼容模式' }}</strong>
        </div>
      </div>
    </section>

    <el-row :gutter="16">
      <el-col :span="12">
        <el-card class="panel-surface">
          <template #header><span>基本信息</span></template>
          <el-form :model="tenantForm" label-position="top" v-loading="loading">
            <el-form-item label="团队名称">
              <el-input v-model="tenantForm.name" />
            </el-form-item>
            <el-form-item label="支持空间标识">
              <el-input :model-value="tenantForm.slug || '--'" readonly />
            </el-form-item>
            <el-alert
              type="info"
              :closable="false"
              title="企业用户可将“支持空间标识”发给客户，客户在个人注册时填写该标识即可进入你的支持门户。"
            />
            <el-form-item>
              <el-button type="primary" @click="updateTenant" :loading="saving">保存</el-button>
            </el-form-item>
          </el-form>
        </el-card>

        <el-card class="panel-surface settings-panel">
          <template #header>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span>数据库迁移状态</span>
              <div style="display:flex;gap:8px">
                <el-button
                  v-if="dbStatus?.can_stamp_baseline"
                  size="small"
                  type="warning"
                  @click="stampBaseline"
                  :loading="stampingBaseline"
                >
                  纳入 Baseline
                </el-button>
                <el-button size="small" @click="loadDbStatus" :loading="loadingDbStatus">刷新</el-button>
              </div>
            </div>
          </template>
          <el-descriptions v-if="dbStatus" :column="1" size="small" border>
            <el-descriptions-item label="数据库">{{ dbStatus.database_url_masked }}</el-descriptions-item>
            <el-descriptions-item label="自动建表">{{ dbStatus.auto_create_tables ? '开启' : '关闭' }}</el-descriptions-item>
            <el-descriptions-item label="建表兼容模式">{{ dbStatus.create_all_active ? '启用中' : '已跳过' }}</el-descriptions-item>
            <el-descriptions-item label="Schema 管理模式">{{ dbStatus.schema_management_mode || '-' }}</el-descriptions-item>
            <el-descriptions-item label="Alembic 配置">{{ dbStatus.alembic_config_present ? '存在' : '缺失' }}</el-descriptions-item>
            <el-descriptions-item label="版本表">{{ dbStatus.alembic_version_present ? '已纳管' : '未纳管' }}</el-descriptions-item>
            <el-descriptions-item label="当前版本">{{ dbStatus.current_revision || '-' }}</el-descriptions-item>
            <el-descriptions-item label="Baseline 版本">{{ dbStatus.baseline_revision || '-' }}</el-descriptions-item>
            <el-descriptions-item label="可纳管">{{ dbStatus.can_stamp_baseline ? '是' : '否' }}</el-descriptions-item>
            <el-descriptions-item label="已识别表数">{{ dbStatus.table_count }}</el-descriptions-item>
            <el-descriptions-item label="受管模型表数">{{ dbStatus.managed_table_count }}</el-descriptions-item>
          </el-descriptions>
          <el-alert
            v-if="dbStatus?.action_message"
            type="success"
            :closable="false"
            style="margin-top:12px"
            :title="dbStatus.action_message"
          />
          <el-alert
            v-if="dbStatus?.warning_message"
            type="warning"
            :closable="false"
            style="margin-top:12px"
            :title="dbStatus.warning_message"
          />
          <el-alert
            v-if="dbStatus?.create_all_skipped_reason === 'alembic_managed'"
            type="success"
            :closable="false"
            style="margin-top:12px"
            title="数据库已纳入 Alembic 管理，启动阶段已跳过 create_all 兼容模式。"
          />
          <el-alert
            v-if="dbStatus?.missing_managed_tables?.length"
            type="error"
            :closable="false"
            style="margin-top:12px"
            :title="`缺失受管表: ${dbStatus.missing_managed_tables.join(', ')}`"
          />
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card class="panel-surface">
          <template #header>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span>API Key 管理</span>
              <el-button type="primary" size="small" @click="showCreateKey = true">创建</el-button>
            </div>
          </template>
          <el-table :data="apiKeys" size="small" v-loading="loadingKeys">
            <el-table-column prop="name" label="名称" />
            <el-table-column prop="key_prefix" label="前缀" width="100" />
            <el-table-column prop="is_active" label="状态" width="60">
              <template #default="{ row }">
                <el-tag :type="row.is_active ? 'success' : 'info'" size="small">{{ row.is_active ? '启用' : '禁用' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="60">
              <template #default="{ row }">
                <el-popconfirm title="确定删除？" @confirm="deleteKey(row.id)">
                  <template #reference>
                    <el-button text type="danger" size="small">删除</el-button>
                  </template>
                </el-popconfirm>
              </template>
            </el-table-column>
          </el-table>
        </el-card>

        <!-- Widget Embed Code -->
        <el-card class="panel-surface settings-panel">
          <template #header><span>嵌入客服组件</span></template>
          <p style="font-size:13px;color:#6b7280;margin-bottom:12px">将以下代码添加到您网站的 &lt;body&gt; 标签前即可嵌入AI客服组件：</p>
          <el-input type="textarea" rows="3" readonly :model-value="embedCode" />
          <el-button size="small" style="margin-top:8px" @click="copyEmbed">复制代码</el-button>
        </el-card>

        <el-card class="panel-surface settings-panel">
          <template #header>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span>工单字段模板</span>
              <div style="display:flex;gap:8px">
                <el-button size="small" @click="addTicketField">新增字段</el-button>
                <el-button size="small" type="primary" @click="saveTicketFields" :loading="savingTicketFields">保存模板</el-button>
              </div>
            </div>
          </template>
          <el-table :data="ticketFields" size="small">
            <el-table-column label="字段编码" width="140">
              <template #default="{ row }">
                <el-input v-model="row.code" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="字段名称" width="140">
              <template #default="{ row }">
                <el-input v-model="row.label" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="类型" width="100">
              <template #default="{ row }">
                <el-select v-model="row.kind" size="small">
                  <el-option label="文本" value="text" />
                  <el-option label="长文本" value="textarea" />
                  <el-option label="枚举" value="enum" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="启用" width="70">
              <template #default="{ row }">
                <el-switch v-model="row.enabled" />
              </template>
            </el-table-column>
            <el-table-column label="必填" width="70">
              <template #default="{ row }">
                <el-switch v-model="row.required" />
              </template>
            </el-table-column>
            <el-table-column label="提取提示" min-width="220">
              <template #default="{ row }">
                <el-input v-model="row.extract_hint" size="small" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80">
              <template #default="{ $index }">
                <el-button text type="danger" size="small" @click="removeTicketField($index)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <!-- Create Key Dialog -->
    <el-dialog v-model="showCreateKey" title="创建 API Key" width="400px">
      <el-form label-position="top">
        <el-form-item label="名称" required>
          <el-input v-model="keyName" placeholder="例: 网站客服组件" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateKey = false">取消</el-button>
        <el-button type="primary" @click="createKey" :loading="creatingKey">创建</el-button>
      </template>
    </el-dialog>

    <!-- Show Created Key Dialog -->
    <el-dialog v-model="showNewKey" title="API Key 已创建" width="500px" :close-on-click-modal="false">
      <el-alert type="warning" :closable="false" style="margin-bottom:12px">
        请立即复制并妥善保存此 Key，关闭后将无法再次查看完整 Key。
      </el-alert>
      <el-input :model-value="newKeyValue" readonly>
        <template #append>
          <el-button @click="copyKey">复制</el-button>
        </template>
      </el-input>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { tenantApi } from '@/api/modules'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const saving = ref(false)
const loadingKeys = ref(false)
const loadingDbStatus = ref(false)
const stampingBaseline = ref(false)
const creatingKey = ref(false)
const savingTicketFields = ref(false)
const showCreateKey = ref(false)
const showNewKey = ref(false)
const tenantForm = reactive({ name: '', slug: '' })
const apiKeys = ref([])
const dbStatus = ref(null)
const ticketFields = ref([])
const keyName = ref('')
const newKeyValue = ref('')

const embedCode = computed(() => {
  const firstKey = apiKeys.value.find(k => k.is_active)
  return `<script src="${location.origin}/api/v1/widget/embed.js" data-api-key="${firstKey?.key_prefix || 'YOUR_API_KEY'}..." data-base-url="${location.origin}"><\/script>`
})

async function loadTenant() {
  loading.value = true
  try {
    const t = await tenantApi.getCurrent()
    tenantForm.name = t.name
    tenantForm.slug = t.slug
  } catch { /* handled */ }
  loading.value = false
}

async function updateTenant() {
  saving.value = true
  try { await tenantApi.update({ name: tenantForm.name }); ElMessage.success('已保存') } catch { /* handled */ }
  saving.value = false
}

async function loadKeys() {
  loadingKeys.value = true
  try { apiKeys.value = await tenantApi.listApiKeys() } catch { /* handled */ }
  loadingKeys.value = false
}

async function loadDbStatus() {
  loadingDbStatus.value = true
  try { dbStatus.value = await tenantApi.getDbStatus() } catch { /* handled */ }
  loadingDbStatus.value = false
}

async function loadTicketFields() {
  try {
    const data = await tenantApi.getTicketFields()
    ticketFields.value = data.fields || []
  } catch { /* handled */ }
}

async function stampBaseline() {
  stampingBaseline.value = true
  try {
    dbStatus.value = await tenantApi.stampDbBaseline()
    ElMessage.success(dbStatus.value?.action_message || '已纳入 baseline')
  } catch { /* handled */ }
  stampingBaseline.value = false
}

async function createKey() {
  if (!keyName.value) return ElMessage.warning('请输入名称')
  creatingKey.value = true
  try {
    const res = await tenantApi.createApiKey({ name: keyName.value })
    newKeyValue.value = res.raw_key
    showCreateKey.value = false
    showNewKey.value = true
    keyName.value = ''
    await loadKeys()
  } catch { /* handled */ }
  creatingKey.value = false
}

function addTicketField() {
  ticketFields.value.push({
    code: '',
    label: '',
    kind: 'text',
    required: false,
    enabled: true,
    extract_hint: '',
  })
}

function removeTicketField(index) {
  ticketFields.value.splice(index, 1)
}

async function saveTicketFields() {
  savingTicketFields.value = true
  try {
    const payload = {
      fields: ticketFields.value.map(item => ({
        code: item.code,
        label: item.label,
        kind: item.kind || 'text',
        required: !!item.required,
        enabled: item.enabled !== false,
        extract_hint: item.extract_hint || '',
      })),
    }
    const data = await tenantApi.updateTicketFields(payload)
    ticketFields.value = data.fields || []
    ElMessage.success('工单字段模板已保存')
  } catch { /* handled */ }
  savingTicketFields.value = false
}

async function deleteKey(id) {
  try { await tenantApi.deleteApiKey(id); ElMessage.success('已删除'); await loadKeys() } catch { /* handled */ }
}

function copyKey() {
  navigator.clipboard.writeText(newKeyValue.value)
  ElMessage.success('已复制')
}

function copyEmbed() {
  navigator.clipboard.writeText(embedCode.value)
  ElMessage.success('已复制嵌入代码')
}

onMounted(() => { loadTenant(); loadKeys(); loadDbStatus(); loadTicketFields() })
</script>

<style scoped lang="scss">
.settings-panel {
  margin-top: 16px;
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

.page-container :deep(.el-table .cell) {
  color: #3b526a;
  font-weight: 500;
}
</style>
