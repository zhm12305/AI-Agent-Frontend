<template>
  <el-container class="layout-container">
    <!-- Sidebar -->
    <el-aside :width="isCollapsed ? '64px' : '220px'" class="layout-aside">
      <div class="logo-area" @click="handleMenuSelect('/')">
        <div class="logo-badge">
          <el-icon :size="24" color="#03111d"><ChatDotRound /></el-icon>
        </div>
        <div v-show="!isCollapsed" class="logo-copy">
          <span class="logo-text">AgentDesk</span>
          <span class="logo-subtext">AI Service Console</span>
        </div>
      </div>
      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapsed"
        background-color="transparent"
        text-color="#99afc7"
        active-text-color="#ecf7ff"
        @select="handleMenuSelect"
      >
        <el-menu-item index="/">
          <el-icon><DataAnalysis /></el-icon>
          <template #title>工作台</template>
        </el-menu-item>
        <el-menu-item index="/conversations" v-if="userStore.hasPermission('conversation.view')">
          <el-icon><ChatLineRound /></el-icon>
          <template #title>会话管理</template>
        </el-menu-item>
        <el-menu-item index="/approvals" v-if="userStore.hasPermission('agent.manage')">
          <el-icon><Finished /></el-icon>
          <template #title>审批待办</template>
        </el-menu-item>
        <el-menu-item index="/tickets" v-if="userStore.hasPermission('ticket.view')">
          <el-icon><Tickets /></el-icon>
          <template #title>工单管理</template>
        </el-menu-item>
        <el-menu-item index="/knowledge" v-if="userStore.hasPermission('knowledge.view')">
          <el-icon><Collection /></el-icon>
          <template #title>知识库</template>
        </el-menu-item>
        <el-menu-item index="/analytics" v-if="userStore.hasPermission('analytics.view')">
          <el-icon><TrendCharts /></el-icon>
          <template #title>数据分析</template>
        </el-menu-item>
        <el-menu-item index="/rules" v-if="userStore.hasPermission('rules.view')">
          <el-icon><SetUp /></el-icon>
          <template #title>规则引擎</template>
        </el-menu-item>
        <el-menu-item index="/evaluation" v-if="userStore.hasPermission('evaluation.view')">
          <el-icon><Finished /></el-icon>
          <template #title>评测中心</template>
        </el-menu-item>
        <el-menu-item index="/notifications" v-if="userStore.hasPermission('notification.view')">
          <el-icon><Bell /></el-icon>
          <template #title>通知管理</template>
        </el-menu-item>
        <el-sub-menu index="/settings-group" v-if="userStore.hasPermission('tenant.manage') || userStore.hasPermission('members.view') || userStore.hasPermission('audit.view')">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>系统设置</span>
          </template>
          <el-menu-item index="/settings" v-if="userStore.hasPermission('tenant.manage')">团队设置</el-menu-item>
          <el-menu-item index="/system-status" v-if="userStore.hasPermission('tenant.manage')">系统状态</el-menu-item>
          <el-menu-item index="/members" v-if="userStore.hasPermission('members.view')">成员管理</el-menu-item>
          <el-menu-item index="/permissions">权限矩阵</el-menu-item>
          <el-menu-item index="/audit-logs" v-if="userStore.hasPermission('audit.view')">审计日志</el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>

    <!-- Main Content -->
    <el-container>
      <el-header class="layout-header">
        <div class="header-left">
          <el-button class="header-toggle" :icon="isCollapsed ? 'Expand' : 'Fold'" text @click="isCollapsed = !isCollapsed" />
          <div class="header-copy">
            <div class="header-title">Enterprise Agent Control</div>
            <div class="header-subtitle">Knowledge-driven service operations with human-in-the-loop guardrails</div>
          </div>
        </div>
        <div class="header-right">
          <div class="header-status">
            <span class="status-dot" />
            <span>System Live</span>
          </div>
          <el-dropdown @command="handleCommand">
            <div class="user-info">
              <el-avatar :size="32" style="background:#4F46E5">
                {{ userStore.user?.name?.charAt(0) }}
              </el-avatar>
              <span class="user-name">{{ userStore.user?.name }}</span>
              <el-icon><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>
                  <el-tag size="small" type="info">{{ userStore.user?.role }}</el-tag>
                  {{ userStore.user?.email }}
                </el-dropdown-item>
                <el-dropdown-item divided command="chat-demo">
                  <el-icon><Monitor /></el-icon> 客服演示
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon> 退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-main class="layout-main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const isCollapsed = ref(false)

const activeMenu = computed(() => {
  const path = route.path
  if (path.startsWith('/knowledge')) return '/knowledge'
  if (path.startsWith('/conversations')) return '/conversations'
  if (path.startsWith('/tickets')) return '/tickets'
  if (path.startsWith('/evaluation')) return '/evaluation'
  return path
})

function handleMenuSelect(index) {
  if (!index || index.endsWith('-group') || index === route.path) return
  router.push(index)
}

function handleCommand(cmd) {
  if (cmd === 'logout') {
    userStore.logout()
    ElMessage.success('已退出登录')
    router.push('/login')
  } else if (cmd === 'chat-demo') {
    window.open('/chat-demo', '_blank')
  }
}
</script>

<style scoped lang="scss">
.layout-container {
  height: 100vh;
  background: transparent;
}
.layout-aside {
  background:
    linear-gradient(180deg, rgba(5, 18, 30, 0.98) 0%, rgba(7, 22, 35, 0.9) 100%);
  transition: width 0.3s;
  overflow: hidden;
  border-right: 1px solid rgba(148, 163, 184, 0.14);
  box-shadow: 16px 0 50px rgba(0, 0, 0, 0.22);
  .el-menu {
    border-right: none;
    padding: 10px 10px 20px;
  }
  :deep(.el-menu-item),
  :deep(.el-sub-menu__title) {
    height: 46px;
    margin-bottom: 6px;
    border-radius: 14px;
  }
  :deep(.el-menu-item.is-active) {
    background: linear-gradient(135deg, rgba(79, 124, 255, 0.28), rgba(99, 230, 255, 0.18)) !important;
    box-shadow: inset 0 0 0 1px rgba(99, 230, 255, 0.16);
  }
}
.logo-area {
  height: 72px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 12px;
  cursor: pointer;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
  padding: 0 18px;
}
.logo-badge {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #68ecff 0%, #7ca8ff 50%, #8bffcb 100%);
  box-shadow: 0 12px 24px rgba(80, 130, 255, 0.28);
}
.logo-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.logo-text {
  color: #f5fbff;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.04em;
}
.logo-subtext {
  color: #7b93ad;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.layout-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(148, 163, 184, 0.16);
  height: 78px;
  padding: 0 28px;
  background: rgba(6, 19, 31, 0.38);
  backdrop-filter: blur(22px);
}
.header-left {
  display: flex;
  align-items: center;
  gap: 14px;
}
.header-toggle {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  color: #c8dbef;
  background: rgba(255, 255, 255, 0.06);
}
.header-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.header-title {
  color: #f3f8ff;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.03em;
}
.header-subtitle {
  color: #86a0bb;
  font-size: 12px;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}
.header-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(148, 163, 184, 0.14);
  color: #b7d7f5;
  font-size: 12px;
  font-weight: 600;
}
.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #6cf7c5;
  box-shadow: 0 0 12px #6cf7c5;
}
.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(148, 163, 184, 0.14);
}
.user-name {
  font-size: 14px;
  color: #eef6ff;
  font-weight: 600;
}
.layout-main {
  background: transparent;
  overflow-y: auto;
}
</style>
