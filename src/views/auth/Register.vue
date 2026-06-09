<template>
  <div class="auth-shell">
    <section class="auth-panel">
      <div class="auth-hero">
        <div class="auth-badge">Workspace Launch</div>
        <el-icon :size="42" class="auth-icon"><ChatDotRound /></el-icon>
        <h1>创建 AgentDesk 账号入口</h1>
        <p>企业可创建自己的客服中台，个人用户则可进入企业开放的支持门户发起咨询。</p>
        <ul class="auth-points">
          <li>多租户团队工作区</li>
          <li>AI 客服与人工协同处理</li>
          <li>知识库、通知与评测一体化</li>
        </ul>
      </div>

      <div class="auth-card">
        <div class="auth-card-copy">
          <h2>创建账号</h2>
          <p>企业注册进入管理后台，个人注册需填写企业提供的支持空间标识。</p>
        </div>
        <el-form ref="formRef" :model="form" :rules="rules" @submit.prevent="handleRegister" label-position="top">
          <el-form-item label="注册类型">
            <el-radio-group v-model="form.account_mode" class="register-mode-group">
              <el-radio-button label="enterprise">企业注册</el-radio-button>
              <el-radio-button label="personal">个人注册</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <template v-if="form.account_mode === 'enterprise'">
            <el-form-item label="团队名称" prop="tenant_name">
              <el-input v-model="form.tenant_name" placeholder="例: 我的团队" size="large" />
            </el-form-item>
            <el-form-item label="团队标识 (URL)" prop="tenant_slug">
              <el-input v-model="form.tenant_slug" placeholder="my-team (仅小写字母、数字和短横线)" size="large" />
            </el-form-item>
          </template>
          <template v-else>
            <el-form-item label="支持空间标识" prop="tenant_slug">
              <el-input v-model="form.tenant_slug" placeholder="请输入企业提供的支持空间标识" size="large" />
            </el-form-item>
          </template>
          <el-form-item label="您的姓名" prop="name">
            <el-input v-model="form.name" placeholder="请输入姓名" size="large" />
          </el-form-item>
          <el-form-item label="邮箱" prop="email">
            <el-input v-model="form.email" placeholder="请输入邮箱" size="large" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input v-model="form.password" type="password" placeholder="至少6位密码" size="large" show-password />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="large" :loading="loading" native-type="submit" class="auth-submit">注 册</el-button>
          </el-form-item>
        </el-form>
        <div class="auth-footer">
          已有账号？<router-link to="/login">立即登录</router-link>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()
const formRef = ref()
const loading = ref(false)

const form = reactive({
  account_mode: 'enterprise', tenant_name: '', tenant_slug: '', name: '', email: '', password: '',
})

const validateTenantName = (_rule, value, callback) => {
  if (form.account_mode !== 'enterprise') return callback()
  if (!String(value || '').trim()) return callback(new Error('请输入团队名称'))
  callback()
}

const validateTenantSlug = (_rule, value, callback) => {
  const text = String(value || '').trim()
  if (!text) return callback(new Error(form.account_mode === 'enterprise' ? '请输入团队标识' : '请输入支持空间标识'))
  if (!/^[a-z0-9-]+$/.test(text)) return callback(new Error('仅支持小写字母、数字和短横线'))
  callback()
}

const rules = {
  tenant_name: [{ validator: validateTenantName, trigger: 'blur' }],
  tenant_slug: [{ validator: validateTenantSlug, trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [{ required: true, type: 'email', message: '请输入有效的邮箱', trigger: 'blur' }],
  password: [{ required: true, min: 6, message: '密码至少6位', trigger: 'blur' }],
}

async function handleRegister() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  if (form.account_mode === 'enterprise' && (!form.tenant_name || !form.tenant_slug)) return
  if (form.account_mode === 'personal' && !form.tenant_slug) return
  loading.value = true
  try {
    const payload = {
      account_mode: form.account_mode,
      tenant_name: form.account_mode === 'enterprise' ? String(form.tenant_name || '').trim() : null,
      tenant_slug: String(form.tenant_slug || '').trim() || null,
      name: String(form.name || '').trim(),
      email: String(form.email || '').trim(),
      password: form.password,
    }
    await userStore.register(payload)
    ElMessage.success('注册成功')
    router.push(userStore.isPortalUser ? '/support' : '/')
  } catch {
    // Error handled by interceptor
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.auth-shell {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background:
    radial-gradient(circle at 15% 18%, rgba(79, 231, 255, 0.16), transparent 32%),
    radial-gradient(circle at 84% 16%, rgba(120, 126, 255, 0.24), transparent 28%),
    linear-gradient(145deg, #04101f 0%, #07192f 38%, #0b2446 100%);
}

.auth-panel {
  width: min(1140px, 100%);
  min-height: 730px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-radius: 28px;
  overflow: hidden;
  border: 1px solid rgba(107, 167, 255, 0.16);
  box-shadow: 0 36px 90px rgba(2, 9, 24, 0.46);
  background: rgba(5, 14, 31, 0.76);
  backdrop-filter: blur(22px);
}

.auth-hero {
  padding: 54px 48px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 16px;
  background:
    linear-gradient(180deg, rgba(9, 27, 56, 0.68), rgba(4, 12, 28, 0.82)),
    radial-gradient(circle at top left, rgba(80, 223, 255, 0.18), transparent 36%);
}

.auth-badge {
  width: fit-content;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(161, 241, 255, 0.94);
  background: rgba(66, 207, 255, 0.12);
  border: 1px solid rgba(107, 217, 255, 0.18);
}

.auth-icon {
  color: #79e6ff;
}

.auth-hero h1 {
  margin: 0;
  font-size: 40px;
  line-height: 1.15;
  color: #f4f8ff;
}

.auth-hero p {
  margin: 0;
  max-width: 470px;
  color: rgba(214, 228, 255, 0.74);
  line-height: 1.8;
}

.auth-points {
  margin: 8px 0 0;
  padding-left: 18px;
  color: rgba(214, 228, 255, 0.8);
  line-height: 2;
}

.auth-card {
  padding: 42px 44px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: rgba(244, 248, 255, 0.98);
}

.auth-card-copy {
  margin-bottom: 18px;
}

.auth-card-copy h2 {
  margin: 0;
  font-size: 28px;
  color: #0b1731;
}

.auth-card-copy p {
  margin: 8px 0 0;
  color: #60708f;
}

.auth-submit {
  width: 100%;
}

.register-mode-group {
  width: 100%;
}

.auth-footer {
  text-align: center;
  font-size: 14px;
  color: #6b7280;
}

.auth-footer a {
  color: #1f75ff;
  font-weight: 600;
}
</style>
