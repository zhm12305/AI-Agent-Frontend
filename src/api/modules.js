import api from './index'

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  refresh: (token) => api.post('/auth/refresh', null, { params: { refresh_token: token } }),
  getMe: () => api.get('/auth/me'),
  getPermissions: () => api.get('/auth/permissions'),
  invite: (data) => api.post('/auth/invite', data),
  acceptInvitation: (data) => api.post('/auth/accept-invitation', data),
}

export const userApi = {
  list: () => api.get('/users'),
  update: (id, data) => api.put(`/users/${id}`, data),
  deactivate: (id) => api.delete(`/users/${id}`),
}

export const tenantApi = {
  getPublic: (slug) => api.get(`/tenants/public/${slug}`),
  getCurrent: () => api.get('/tenants/current'),
  getDbStatus: () => api.get('/tenants/system/db-status'),
  stampDbBaseline: () => api.post('/tenants/system/db-status/stamp-baseline'),
  getRuntimeStatus: () => api.get('/tenants/system/runtime-status'),
  getRolePermissions: () => api.get('/tenants/system/role-permissions'),
  updateRolePermissions: (data) => api.put('/tenants/system/role-permissions', data),
  getTicketFields: () => api.get('/tenants/system/ticket-fields'),
  updateTicketFields: (data) => api.put('/tenants/system/ticket-fields', data),
  update: (data) => api.put('/tenants/current', data),
  createApiKey: (data) => api.post('/tenants/api-keys', data),
  listApiKeys: () => api.get('/tenants/api-keys'),
  deleteApiKey: (id) => api.delete(`/tenants/api-keys/${id}`),
}

export const knowledgeApi = {
  list: () => api.get('/knowledge'),
  create: (data) => api.post('/knowledge', data),
  get: (id) => api.get(`/knowledge/${id}`),
  update: (id, data) => api.put(`/knowledge/${id}`, data),
  delete: (id) => api.delete(`/knowledge/${id}`),
  listDocuments: (kbId) => api.get(`/knowledge/${kbId}/documents`),
  getDocumentAccess: (kbId, docId) => api.get(`/knowledge/${kbId}/documents/${docId}/access`),
  uploadDocument: (kbId, file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post(`/knowledge/${kbId}/documents/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    })
  },
  importUrl: (kbId, data) => api.post(`/knowledge/${kbId}/documents/import-url`, data),
  deleteDocument: (kbId, docId) => api.delete(`/knowledge/${kbId}/documents/${docId}`),
  rebuild: (kbId) => api.post(`/knowledge/${kbId}/rebuild`),
}

export const chatApi = {
  sendPublic: (tenantSlug, data) => api.post(`/chat/public/${tenantSlug}/send`, data),
  getPublicMessages: (tenantSlug, conversationId) => api.get(`/chat/public/${tenantSlug}/conversations/${conversationId}/messages`),
  sendAuth: (data) => api.post('/chat/send-auth', data),
  sendDemo: (data) => api.post('/chat/send-demo', data),
  listConversations: (params) => api.get('/chat/conversations', { params }),
  getConversation: (id) => api.get(`/chat/conversations/${id}`),
  transfer: (id, data) => api.post(`/chat/conversations/${id}/transfer`, data),
  agentReply: (id, data) => api.post(`/chat/conversations/${id}/reply`, data),
  close: (id) => api.post(`/chat/conversations/${id}/close`),
  batchClose: (data) => api.post('/chat/conversations/actions/batch-close', data),
  approveDraft: (data) => api.post('/chat/messages/approve', data),
}

export const agentRunApi = {
  listPendingApprovals: (params) => api.get('/agent-runs/pending-approvals', { params }),
  listByConversation: (conversationId, params) => api.get(`/agent-runs/conversation/${conversationId}`, { params }),
  getDetail: (runId) => api.get(`/agent-runs/${runId}`),
  getLineage: (runId) => api.get(`/agent-runs/${runId}/lineage`),
  resume: (runId, data) => api.post(`/agent-runs/${runId}/resume`, data),
  cancel: (runId, data) => api.post(`/agent-runs/${runId}/cancel`, data),
  restoreCheckpoint: (runId, data) => api.post(`/agent-runs/${runId}/restore-checkpoint`, data),
}

export const jobApi = {
  getDetail: (jobId) => api.get(`/jobs/${jobId}`),
  listByTarget: (targetType, targetId, params) => api.get(`/jobs/target/${targetType}/${targetId}`, { params }),
}

export const ticketApi = {
  list: (params) => api.get('/tickets', { params }),
  create: (data) => api.post('/tickets', data),
  get: (id) => api.get(`/tickets/${id}`),
  update: (id, data) => api.put(`/tickets/${id}`, data),
  batchAssign: (data) => api.post('/tickets/actions/batch-assign', data),
  addComment: (id, data) => api.post(`/tickets/${id}/comments`, data),
  extractFields: (id) => api.post(`/tickets/${id}/extract-fields`),
}

export const slaApi = {
  listPolicies: (params) => api.get('/sla/policies', { params }),
  createPolicy: (data) => api.post('/sla/policies', data),
  updatePolicy: (id, data) => api.put(`/sla/policies/${id}`, data),
  deletePolicy: (id) => api.delete(`/sla/policies/${id}`),
  scan: (params) => api.get('/sla/scan', { params }),
  scanNotify: (params) => api.post('/sla/scan-notify', null, { params }),
  scanEscalate: (params) => api.post('/sla/scan-escalate', null, { params }),
  autoStatus: () => api.get('/sla/auto-status'),
}

export const auditApi = {
  list: (params) => api.get('/audit-logs', { params }),
}

export const analyticsApi = {
  overview: (params) => api.get('/analytics/overview', { params }),
  trends: (params) => api.get('/analytics/trends', { params }),
  hotQuestions: (params) => api.get('/analytics/hot-questions', { params }),
  unresolvedClusters: (params) => api.get('/analytics/unresolved-clusters', { params }),
  agentWorkloads: () => api.get('/analytics/agent-workloads'),
}

export const feedbackApi = {
  create: (data) => api.post('/feedback', data),
  list: (params) => api.get('/feedback', { params }),
  updateVerdict: (id, data) => api.put(`/feedback/${id}/verdict`, data),
}

export const ruleApi = {
  list: () => api.get('/rules'),
  create: (data) => api.post('/rules', data),
  update: (id, data) => api.put(`/rules/${id}`, data),
  delete: (id) => api.delete(`/rules/${id}`),
}

export const evaluationApi = {
  // Datasets
  listDatasets: () => api.get('/evaluation/datasets'),
  createDataset: (data) => api.post('/evaluation/datasets', data),
  getDataset: (id) => api.get(`/evaluation/datasets/${id}`),
  deleteDataset: (id) => api.delete(`/evaluation/datasets/${id}`),
  // Items
  listItems: (datasetId) => api.get(`/evaluation/datasets/${datasetId}/items`),
  addItem: (datasetId, data) => api.post(`/evaluation/datasets/${datasetId}/items`, data),
  batchAddItems: (datasetId, data) => api.post(`/evaluation/datasets/${datasetId}/items/batch`, data),
  // Runs
  listRuns: (datasetId) => api.get(`/evaluation/datasets/${datasetId}/runs`),
  createRun: (datasetId, data) => api.post(`/evaluation/datasets/${datasetId}/runs`, data),
  setBaseline: (runId) => api.post(`/evaluation/runs/${runId}/set-baseline`),
  getRunDetail: (runId) => api.get(`/evaluation/runs/${runId}`),
  compareRuns: (data) => api.post('/evaluation/compare', data),
}

export const notificationApi = {
  // Channels
  listChannels: () => api.get('/notifications/channels'),
  createChannel: (data) => api.post('/notifications/channels', data),
  updateChannel: (id, data) => api.put(`/notifications/channels/${id}`, data),
  deleteChannel: (id) => api.delete(`/notifications/channels/${id}`),
  testChannel: (data) => api.post('/notifications/channels/test', data),
  // Rules
  listRules: () => api.get('/notifications/rules'),
  createRule: (data) => api.post('/notifications/rules', data),
  updateRule: (id, data) => api.put(`/notifications/rules/${id}`, data),
  deleteRule: (id) => api.delete(`/notifications/rules/${id}`),
  // Logs
  listLogs: () => api.get('/notifications/logs'),
  retryLog: (id) => api.post(`/notifications/logs/${id}/retry`),
}
