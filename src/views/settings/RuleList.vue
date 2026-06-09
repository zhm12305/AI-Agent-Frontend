<template>
  <div class="page-container">
    <section class="hero-banner glass-card">
      <div>
        <h2>规则引擎</h2>
        <p class="page-subtitle">配置自动路由、转人工、建单与优先级调整规则，让客服策略和 Agent 工作流协同生效。</p>
      </div>
      <div class="hero-chip-row">
        <div class="hero-chip">
          <span>规则总数</span>
          <strong>{{ rules.length }}</strong>
        </div>
        <div class="hero-chip">
          <span>启用规则</span>
          <strong>{{ enabledCount }}</strong>
        </div>
        <div class="hero-chip">
          <span>累计触发</span>
          <strong>{{ totalTriggers }}</strong>
        </div>
      </div>
      <div class="toolbar-group rules-actions">
        <el-button type="primary" @click="showCreate = true" :icon="Plus">新建规则</el-button>
      </div>
    </section>

    <el-card class="panel-surface">
      <el-table :data="rules" v-loading="loading" class="dashboard-table">
        <el-table-column prop="name" label="规则名称" />
        <el-table-column prop="description" label="描述" show-overflow-tooltip />
        <el-table-column prop="priority" label="优先级" width="80" sortable />
        <el-table-column prop="is_enabled" label="状态" width="80">
          <template #default="{ row }">
            <el-switch v-model="row.is_enabled" @change="toggleRule(row)" />
          </template>
        </el-table-column>
        <el-table-column prop="trigger_count" label="触发次数" width="90" />
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button text type="primary" size="small" @click="editRule(row)">编辑</el-button>
            <el-popconfirm title="确定删除？" @confirm="deleteRule(row.id)">
              <template #reference>
                <el-button text type="danger" size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Create/Edit Dialog -->
    <el-dialog v-model="showCreate" :title="editingId ? '编辑规则' : '新建规则'" width="640px">
      <el-form :model="form" label-position="top">
        <el-form-item label="规则名称" required>
          <el-input v-model="form.name" placeholder="例: 投诉自动升级" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" placeholder="规则说明" />
        </el-form-item>
        <el-form-item label="优先级">
          <el-input-number v-model="form.priority" :min="0" :max="100" />
        </el-form-item>
        <el-form-item label="条件 (JSON)">
          <el-input v-model="form.conditions" type="textarea" rows="4"
            :placeholder='`[{\"field\":\"keyword\",\"op\":\"contains\",\"value\":[\"投诉\",\"退款\"]}]`' />
        </el-form-item>
        <el-form-item label="动作 (JSON)">
          <el-input v-model="form.actions" type="textarea" rows="4"
            :placeholder='`[{\"type\":\"require_human\",\"value\":true},{\"type\":\"set_priority\",\"value\":\"urgent\"}]`' />
        </el-form-item>
          <el-collapse class="rule-help">
            <el-collapse-item title="条件和动作说明">
            <div class="rule-help-copy">
              <p><strong>条件字段(field):</strong> keyword(关键词), category(分类), message_count(消息数), sentiment(情感)</p>
              <p><strong>操作符(op):</strong> contains, not_contains, eq, gt, lt</p>
              <p><strong>动作类型(type):</strong> require_human(转人工), auto_create_ticket(自动建单), set_priority(设置优先级), set_category(设置分类), escalate(升级)</p>
            </div>
          </el-collapse-item>
        </el-collapse>
      </el-form>
      <template #footer>
        <el-button @click="showCreate = false; editingId = null">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">{{ editingId ? '更新' : '创建' }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ruleApi } from '@/api/modules'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'

const loading = ref(false)
const saving = ref(false)
const showCreate = ref(false)
const editingId = ref(null)
const rules = ref([])
const form = reactive({ name: '', description: '', conditions: '', actions: '', priority: 0 })
const enabledCount = computed(() => rules.value.filter(item => item.is_enabled).length)
const totalTriggers = computed(() => rules.value.reduce((sum, item) => sum + (item.trigger_count || 0), 0))

async function loadRules() {
  loading.value = true
  try { rules.value = await ruleApi.list() } catch { /* handled */ }
  loading.value = false
}

function editRule(rule) {
  editingId.value = rule.id
  form.name = rule.name; form.description = rule.description || ''
  form.conditions = rule.conditions; form.actions = rule.actions; form.priority = rule.priority
  showCreate.value = true
}

async function handleSave() {
  if (!form.name || !form.conditions || !form.actions) return ElMessage.warning('请填写完整')
  try { JSON.parse(form.conditions); JSON.parse(form.actions) } catch { return ElMessage.error('JSON 格式无效') }
  saving.value = true
  try {
    if (editingId.value) {
      await ruleApi.update(editingId.value, form)
    } else {
      await ruleApi.create(form)
    }
    ElMessage.success(editingId.value ? '已更新' : '已创建')
    showCreate.value = false; editingId.value = null
    form.name = ''; form.description = ''; form.conditions = ''; form.actions = ''; form.priority = 0
    await loadRules()
  } catch { /* handled */ }
  saving.value = false
}

async function toggleRule(rule) {
  try { await ruleApi.update(rule.id, { is_enabled: rule.is_enabled }) } catch { /* handled */ }
}

async function deleteRule(id) {
  try { await ruleApi.delete(id); ElMessage.success('已删除'); await loadRules() } catch { /* handled */ }
}

onMounted(loadRules)
</script>

<style scoped lang="scss">
.rules-actions {
  margin-left: auto;
}

.rule-help-copy {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 2;
}
</style>
