import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/auth/Login.vue'),
    meta: { guest: true },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/auth/Register.vue'),
    meta: { guest: true },
  },
  {
    path: '/invite/:token',
    name: 'AcceptInvite',
    component: () => import('@/views/auth/AcceptInvite.vue'),
    meta: { guest: true },
  },
  {
    path: '/',
    component: () => import('@/views/dashboard/Layout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'Dashboard', component: () => import('@/views/dashboard/Home.vue') },
      { path: 'knowledge', name: 'Knowledge', component: () => import('@/views/knowledge/KnowledgeList.vue'), meta: { permission: 'knowledge.view' } },
      { path: 'knowledge/:id', name: 'KnowledgeDetail', component: () => import('@/views/knowledge/KnowledgeDetail.vue'), meta: { permission: 'knowledge.view' } },
      { path: 'conversations', name: 'Conversations', component: () => import('@/views/chat/ConversationList.vue'), meta: { permission: 'conversation.view' } },
      { path: 'approvals', name: 'ApprovalInbox', component: () => import('@/views/chat/ApprovalInbox.vue'), meta: { permission: 'agent.manage' } },
      { path: 'conversations/:id', name: 'ConversationDetail', component: () => import('@/views/chat/ConversationDetail.vue'), meta: { permission: 'conversation.view' } },
      { path: 'tickets', name: 'Tickets', component: () => import('@/views/tickets/TicketList.vue'), meta: { permission: 'ticket.view' } },
      { path: 'tickets/:id', name: 'TicketDetail', component: () => import('@/views/tickets/TicketDetail.vue'), meta: { permission: 'ticket.view' } },
      { path: 'analytics', name: 'Analytics', component: () => import('@/views/analytics/AnalyticsDashboard.vue'), meta: { permission: 'analytics.view' } },
      { path: 'rules', name: 'Rules', component: () => import('@/views/settings/RuleList.vue'), meta: { permission: 'rules.view' } },
      { path: 'evaluation', name: 'Evaluation', component: () => import('@/views/evaluation/EvaluationCenter.vue'), meta: { permission: 'evaluation.view' } },
      { path: 'evaluation/:datasetId', name: 'EvalDatasetDetail', component: () => import('@/views/evaluation/EvalDatasetDetail.vue'), meta: { permission: 'evaluation.view' } },
      { path: 'notifications', name: 'Notifications', component: () => import('@/views/notification/NotificationManager.vue'), meta: { permission: 'notification.view' } },
      { path: 'settings', name: 'Settings', component: () => import('@/views/settings/Settings.vue'), meta: { permission: 'tenant.manage' } },
      { path: 'system-status', name: 'SystemStatus', component: () => import('@/views/settings/SystemStatus.vue'), meta: { permission: 'tenant.manage' } },
      { path: 'members', name: 'Members', component: () => import('@/views/settings/Members.vue'), meta: { permission: 'members.view' } },
      { path: 'permissions', name: 'Permissions', component: () => import('@/views/settings/Permissions.vue'), meta: { permission: 'tenant.manage' } },
      { path: 'audit-logs', name: 'AuditLogs', component: () => import('@/views/settings/AuditLog.vue'), meta: { permission: 'audit.view' } },
    ],
  },
  {
    path: '/chat-demo',
    name: 'ChatDemo',
    component: () => import('@/views/chat/ChatDemo.vue'),
  },
  {
    path: '/support/:tenantSlug',
    name: 'PublicSupportPortal',
    component: () => import('@/views/chat/SupportPortal.vue'),
    meta: { publicPortal: true },
  },
  {
    path: '/support',
    name: 'SupportPortal',
    component: () => import('@/views/chat/SupportPortal.vue'),
    meta: { requiresAuth: true, portalOnly: true },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to, from, next) => {
  const userStore = useUserStore()
  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    next({ name: 'Login' })
  } else if (to.meta.guest && userStore.isLoggedIn) {
    next({ name: userStore.isPortalUser ? 'SupportPortal' : 'Dashboard' })
  } else if (to.meta.requiresAuth && userStore.isLoggedIn) {
    if (!userStore.permissions.length) {
      try {
        await userStore.loadPermissions()
      } catch {
        next({ name: 'Login' })
        return
      }
    }
    if (userStore.isPortalUser && !to.meta.portalOnly) {
      next({ name: 'SupportPortal' })
      return
    }
    if (!userStore.isPortalUser && to.meta.portalOnly) {
      next({ name: 'Dashboard' })
      return
    }
    if (to.meta.permission && !userStore.hasPermission(to.meta.permission)) {
      next({ name: userStore.isPortalUser ? 'SupportPortal' : 'Dashboard' })
      return
    }
    next()
  } else {
    next()
  }
})

export default router
