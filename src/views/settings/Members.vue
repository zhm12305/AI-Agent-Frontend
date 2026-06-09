<template>
  <div class="page-container">
    <section class="hero-banner glass-card">
      <div>
        <h2>成员管理</h2>
        <p class="page-subtitle">管理团队成员角色、在线状态和邀请入口，形成统一的人力协作控制台。</p>
      </div>
      <div class="hero-chip-row">
        <div class="hero-chip">
          <span>成员总数</span>
          <strong>{{ members.length }}</strong>
        </div>
        <div class="hero-chip">
          <span>在线人数</span>
          <strong>{{ onlineCount }}</strong>
        </div>
        <div class="hero-chip">
          <span>管理员</span>
          <strong>{{ adminCount }}</strong>
        </div>
      </div>
      <div class="toolbar-group members-actions">
        <el-button v-if="userStore.hasPermission('members.manage')" type="primary" @click="showInvite = true" :icon="Plus">邀请成员</el-button>
      </div>
    </section>
    <el-card class="panel-surface">
      <el-table :data="members" v-loading="loading" class="dashboard-table">
        <el-table-column prop="name" label="姓名" width="140" />
        <el-table-column prop="email" label="邮箱" />
        <el-table-column prop="role" label="角色" width="100">
          <template #default="{ row }">
            <el-tag :type="row.role === 'admin' ? 'danger' : row.role === 'agent' ? '' : 'info'" size="small">
              {{ userStore.getRoleLabel(row.role) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="is_active" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'" size="small">{{ row.is_active ? '活跃' : '禁用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="is_online" label="在线" width="60">
          <template #default="{ row }">
            <span :style="{color: row.is_online ? '#10b981' : '#d1d5db'}">●</span>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="加入时间" width="140">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="140">
          <template #default="{ row }">
            <el-select v-model="row.role" size="small" style="width:90px" @change="updateRole(row)" :disabled="row.id === userStore.user?.id || !userStore.hasPermission('members.manage')">
              <el-option
                v-for="item in roleOptions"
                :key="item.role"
                :label="item.label"
                :value="item.role"
              />
            </el-select>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Invite Dialog -->
    <el-dialog v-model="showInvite" title="邀请成员" width="420px">
      <el-form label-position="top">
        <el-form-item label="邮箱" required>
          <el-input v-model="inviteForm.email" placeholder="被邀请人邮箱" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="inviteForm.role" style="width:100%">
            <el-option
              v-for="item in roleOptions"
              :key="`invite-${item.role}`"
              :label="item.label"
              :value="item.role"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showInvite = false">取消</el-button>
        <el-button type="primary" @click="handleInvite" :loading="inviting">发送邀请</el-button>
      </template>
    </el-dialog>

    <!-- Invite Link Dialog -->
    <el-dialog v-model="showInviteLink" title="邀请链接" width="500px">
      <el-alert type="success" :closable="false" style="margin-bottom:12px">邀请已创建，请将以下链接发送给被邀请人：</el-alert>
      <el-input :model-value="inviteLink" readonly>
        <template #append>
          <el-button @click="copyLink">复制</el-button>
        </template>
      </el-input>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useUserStore } from '@/stores/user'
import { userApi, authApi } from '@/api/modules'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import dayjs from 'dayjs'

const userStore = useUserStore()
const loading = ref(false)
const inviting = ref(false)
const showInvite = ref(false)
const showInviteLink = ref(false)
const inviteLink = ref('')
const members = ref([])
const inviteForm = reactive({ email: '', role: 'agent' })
const formatTime = (t) => t ? dayjs(t).format('YYYY-MM-DD') : ''
const onlineCount = computed(() => members.value.filter(item => item.is_online).length)
const adminCount = computed(() => members.value.filter(item => item.role === 'admin').length)
const roleOptions = computed(() => userStore.availableRoles.length
  ? userStore.availableRoles
  : [
      { role: 'admin', label: '管理员' },
      { role: 'agent', label: '客服' },
      { role: 'visitor', label: '访客' },
    ])

async function loadMembers() {
  loading.value = true
  try { members.value = await userApi.list() } catch { /* handled */ }
  loading.value = false
}

async function updateRole(row) {
  try { await userApi.update(row.id, { role: row.role }); ElMessage.success('角色已更新') } catch { await loadMembers() }
}

async function handleInvite() {
  if (!inviteForm.email) return ElMessage.warning('请输入邮箱')
  inviting.value = true
  try {
    const res = await authApi.invite(inviteForm)
    inviteLink.value = `${location.origin}/invite/${res.token}`
    showInvite.value = false
    showInviteLink.value = true
    inviteForm.email = ''; inviteForm.role = roleOptions.value.find(item => item.role === 'agent')?.role || roleOptions.value[0]?.role || 'agent'
  } catch { /* handled */ }
  inviting.value = false
}

function copyLink() {
  navigator.clipboard.writeText(inviteLink.value)
  ElMessage.success('已复制')
}

onMounted(loadMembers)
</script>

<style scoped lang="scss">
.members-actions {
  margin-left: auto;
}
</style>
