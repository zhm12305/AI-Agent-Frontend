import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/api/modules'

export const useUserStore = defineStore('user', () => {
  const user = ref(null)
  const accessToken = ref('')
  const refreshToken = ref('')
  const permissions = ref([])
  const permissionLabels = ref({})
  const roleMatrix = ref([])

  const isLoggedIn = computed(() => !!accessToken.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isPortalUser = computed(() => user.value?.role === 'visitor')
  const tenantId = computed(() => user.value?.tenant_id)
  const roleLabelMap = computed(() => {
    const base = { admin: '管理员', agent: '客服', visitor: '支持用户' }
    for (const item of roleMatrix.value || []) {
      if (item?.role) base[item.role] = item.role_label || item.role
    }
    return base
  })
  const availableRoles = computed(() => (roleMatrix.value || []).map(item => ({
    role: item.role,
    label: item.role_label || item.role,
    builtin: !!item.builtin,
  })))

  function setAuth(data) {
    accessToken.value = data.access_token
    refreshToken.value = data.refresh_token
    user.value = data.user
    localStorage.setItem('access_token', data.access_token)
    localStorage.setItem('refresh_token', data.refresh_token)
    localStorage.setItem('user', JSON.stringify(data.user))
  }

  function setPermissions(payload) {
    permissions.value = payload?.permissions || []
    permissionLabels.value = payload?.permission_labels || {}
    roleMatrix.value = payload?.role_matrix || []
    localStorage.setItem('permissions', JSON.stringify(permissions.value))
    localStorage.setItem('permission_labels', JSON.stringify(permissionLabels.value))
    localStorage.setItem('role_matrix', JSON.stringify(roleMatrix.value))
  }

  function loadFromStorage() {
    const token = localStorage.getItem('access_token')
    const rToken = localStorage.getItem('refresh_token')
    const userData = localStorage.getItem('user')
    if (token && userData) {
      accessToken.value = token
      refreshToken.value = rToken || ''
      try {
        user.value = JSON.parse(userData)
        permissions.value = JSON.parse(localStorage.getItem('permissions') || '[]')
        permissionLabels.value = JSON.parse(localStorage.getItem('permission_labels') || '{}')
        roleMatrix.value = JSON.parse(localStorage.getItem('role_matrix') || '[]')
      } catch {
        logout()
      }
    }
  }

  async function login(email, password) {
    const data = await authApi.login({ email, password })
    setAuth(data)
    await loadPermissions()
    return data
  }

  async function register(form) {
    const data = await authApi.register(form)
    setAuth(data)
    await loadPermissions()
    return data
  }

  async function loadPermissions() {
    if (!accessToken.value) return
    const payload = await authApi.getPermissions()
    setPermissions(payload)
    return payload
  }

  function hasPermission(code) {
    return permissions.value.includes(code)
  }

  function getRoleLabel(role) {
    return roleLabelMap.value[role] || role || '-'
  }

  function logout() {
    user.value = null
    accessToken.value = ''
    refreshToken.value = ''
    permissions.value = []
    permissionLabels.value = {}
    roleMatrix.value = []
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('user')
    localStorage.removeItem('permissions')
    localStorage.removeItem('permission_labels')
    localStorage.removeItem('role_matrix')
  }

  return {
    user, accessToken, refreshToken, permissions, permissionLabels, roleMatrix,
    isLoggedIn, isAdmin, isPortalUser, tenantId, roleLabelMap, availableRoles,
    setAuth, setPermissions, loadFromStorage, login, register, loadPermissions, hasPermission, getRoleLabel, logout,
  }
})
