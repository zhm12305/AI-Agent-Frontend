<template>
  <div class="page-container">
    <section class="hero-banner glass-card">
      <div>
        <h2>权限矩阵</h2>
        <p class="page-subtitle">查看当前账号权限，并按租户维度配置角色矩阵，让客服、访客和管理员职责边界可控且透明。</p>
      </div>
      <div class="hero-chip-row">
        <div class="hero-chip">
          <span>当前角色</span>
          <strong>{{ roleLabel(userStore.user?.role) }}</strong>
        </div>
        <div class="hero-chip">
          <span>当前权限数</span>
          <strong>{{ userStore.permissions.length }}</strong>
        </div>
        <div class="hero-chip">
          <span>可编辑</span>
          <strong>{{ canManage ? '是' : '否' }}</strong>
        </div>
      </div>
    </section>

    <el-card class="panel-surface permissions-panel">
      <template #header><span>当前账号权限</span></template>
      <el-alert
        :title="`当前角色：${roleLabel(userStore.user?.role)}`"
        type="info"
        :closable="false"
        style="margin-bottom:12px"
      />
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <el-tag v-for="code in userStore.permissions" :key="code" size="small">
          {{ userStore.permissionLabels[code] || code }}
        </el-tag>
      </div>
    </el-card>

    <el-card class="panel-surface permissions-panel">
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>租户角色权限矩阵</span>
          <div style="display:flex;gap:8px">
            <el-button size="small" @click="loadMatrix" :loading="loading">刷新</el-button>
            <el-button
              v-if="canManage"
              size="small"
              type="primary"
              @click="saveMatrix"
              :loading="saving"
            >
              保存权限矩阵
            </el-button>
          </div>
        </div>
      </template>

      <el-alert
        v-if="mandatoryAdminPermissions.length"
        type="warning"
        :closable="false"
        style="margin-bottom:12px"
        :title="`管理员必选权限：${mandatoryAdminPermissions.map(code => permissionLabels[code] || code).join('、')}`"
      />

      <div class="toolbar-group" style="margin-bottom: 12px;" v-if="canManage">
        <el-input v-model="newRole.code" placeholder="角色编码，例如 reviewer" style="width: 180px" />
        <el-input v-model="newRole.label" placeholder="角色名称，例如 审核员" style="width: 180px" />
        <el-button type="primary" plain @click="addRole">新增角色</el-button>
      </div>

      <el-table :data="roleRows" stripe v-loading="loading" class="dashboard-table">
        <el-table-column prop="role" label="角色" width="220">
          <template #default="{ row }">
            <div class="role-cell">
              <el-input
                v-if="canManage && !row.builtin"
                v-model="editableRoleLabels[row.role]"
                size="small"
                placeholder="角色名称"
              />
              <span v-else>{{ editableRoleLabels[row.role] || roleLabel(row.role) }}</span>
              <el-tag size="small" :type="row.builtin ? 'danger' : 'info'">
                {{ row.builtin ? '内置' : '自定义' }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="角色编码" width="160">
          <template #default="{ row }">
            <span class="role-code">{{ row.role }}</span>
          </template>
        </el-table-column>
        <el-table-column label="权限配置" min-width="520">
          <template #default="{ row }">
            <el-checkbox-group
              v-model="editableMatrix[row.role]"
              :disabled="!canManage"
            >
              <div class="permission-grid">
                <el-checkbox
                  v-for="item in permissionOptions"
                  :key="`${row.role}-${item.code}`"
                  :label="item.code"
                  :disabled="isMandatoryForRole(row.role, item.code) || !canManage"
                >
                  {{ item.label }}
                </el-checkbox>
              </div>
            </el-checkbox-group>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button
              v-if="canManage && !row.builtin"
              size="small"
              type="danger"
              plain
              @click="removeRole(row.role)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { tenantApi } from '@/api/modules'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
const loading = ref(false)
const saving = ref(false)
const editableMatrix = ref({ admin: [], agent: [], visitor: [] })
const editableRoleLabels = ref({ admin: '管理员', agent: '客服', visitor: '访客' })
const permissionLabels = ref({})
const mandatoryAdminPermissions = ref([])
const builtinRoles = ref(['admin', 'agent', 'visitor'])
const newRole = ref({ code: '', label: '' })

const canManage = computed(() => userStore.hasPermission('tenant.manage'))
const roleRows = computed(() => Object.keys(editableMatrix.value).map(role => ({
  role,
  builtin: builtinRoles.value.includes(role),
})))
const permissionOptions = computed(() => Object.entries(permissionLabels.value || {}).map(([code, label]) => ({ code, label })))

function roleLabel(role) {
  return editableRoleLabels.value[role] || userStore.getRoleLabel(role)
}

function normalizeMatrix(roleMatrix) {
  const next = {}
  const labels = {}
  for (const item of roleMatrix || []) {
    if (!item?.role) continue
    next[item.role] = [...(item.permissions || [])]
    labels[item.role] = item.role_label || item.role
  }
  for (const role of builtinRoles.value) {
    next[role] ||= []
    labels[role] ||= userStore.getRoleLabel(role)
  }
  editableMatrix.value = next
  editableRoleLabels.value = labels
}

function isMandatoryForRole(role, code) {
  return role === 'admin' && mandatoryAdminPermissions.value.includes(code)
}

function normalizeRoleCode(raw) {
  return String(raw || '').trim().toLowerCase()
}

function addRole() {
  const code = normalizeRoleCode(newRole.value.code)
  const label = String(newRole.value.label || '').trim()
  if (!code) return ElMessage.warning('请输入角色编码')
  if (!/^[a-z][a-z0-9_-]{1,49}$/.test(code)) return ElMessage.warning('角色编码需以字母开头，只能包含字母、数字、下划线和短横线')
  if (editableMatrix.value[code]) return ElMessage.warning('角色编码已存在')
  editableMatrix.value = { ...editableMatrix.value, [code]: [] }
  editableRoleLabels.value = { ...editableRoleLabels.value, [code]: label || code }
  newRole.value = { code: '', label: '' }
}

function removeRole(role) {
  const next = { ...editableMatrix.value }
  const labels = { ...editableRoleLabels.value }
  delete next[role]
  delete labels[role]
  editableMatrix.value = next
  editableRoleLabels.value = labels
}

async function loadMatrix() {
  loading.value = true
  try {
    const payload = await tenantApi.getRolePermissions()
    permissionLabels.value = payload.permission_labels || {}
    mandatoryAdminPermissions.value = payload.mandatory_admin_permissions || []
    builtinRoles.value = payload.builtin_roles || ['admin', 'agent', 'visitor']
    normalizeMatrix(payload.role_matrix || [])
  } catch { /* handled globally */ }
  loading.value = false
}

async function saveMatrix() {
  saving.value = true
  try {
    const payload = await tenantApi.updateRolePermissions({
      roles: editableMatrix.value,
      role_labels: editableRoleLabels.value,
    })
    permissionLabels.value = payload.permission_labels || {}
    mandatoryAdminPermissions.value = payload.mandatory_admin_permissions || []
    builtinRoles.value = payload.builtin_roles || ['admin', 'agent', 'visitor']
    normalizeMatrix(payload.role_matrix || [])
    await userStore.loadPermissions()
    ElMessage.success('权限矩阵已更新')
  } catch { /* handled globally */ }
  saving.value = false
}

onMounted(loadMatrix)
</script>

<style scoped>
.permissions-panel {
  margin-bottom: 16px;
}

.permission-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(180px, 1fr));
  gap: 8px 16px;
}

.role-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.role-code {
  color: rgba(226, 232, 240, 0.86);
  font-family: 'JetBrains Mono', monospace;
}
</style>
