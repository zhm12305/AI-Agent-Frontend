<template>
  <div class="auth-shell">
    <section class="auth-panel">
      <div class="auth-hero">
        <div class="auth-badge">AI Service Control</div>
        <el-icon :size="42" class="auth-icon"><ChatDotRound /></el-icon>
        <h1>AgentDesk</h1>
        <p>面向企业客服、知识运营与工单自动化的一体化控制台。</p>
        <div class="auth-metrics">
          <div class="auth-metric">
            <span>Agent Flow</span>
            <strong>LangGraph</strong>
          </div>
          <div class="auth-metric">
            <span>Model Runtime</span>
            <strong>LangChain</strong>
          </div>
        </div>
      </div>

      <div class="auth-card">
        <div class="auth-card-copy">
          <h2>登录工作区</h2>
          <p>企业管理员、客服和运营成员登录后进入后台工作区。</p>
        </div>
        <el-form ref="formRef" :model="form" :rules="rules" @submit.prevent="handleLogin" label-position="top">
          <el-form-item label="邮箱" prop="email">
            <el-input v-model="form.email" placeholder="请输入邮箱" prefix-icon="Message" size="large" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input v-model="form.password" type="password" placeholder="请输入密码" prefix-icon="Lock" size="large" show-password />
          </el-form-item>
          <div v-if="loginError" class="auth-error">{{ loginError }}</div>
          <el-form-item>
            <el-button type="primary" size="large" :loading="loading" native-type="submit" class="auth-submit">登 录</el-button>
          </el-form-item>
        </el-form>
        <div class="auth-footer">
          还没有账号？<router-link to="/register">立即注册</router-link>
        </div>

        <div class="public-support-card">
          <div>
            <span>消费者无需登录</span>
            <strong>咨询星环智联产品问题</strong>
          </div>
          <el-button type="primary" plain @click="goPublicSupport">进入客服</el-button>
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
const loginError = ref('')

const form = reactive({ email: '', password: '' })
const rules = {
  email: [{ required: true, type: 'email', message: '请输入有效的邮箱', trigger: 'blur' }],
  password: [{ required: true, min: 6, message: '密码至少6位', trigger: 'blur' }],
}

async function handleLogin() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  loginError.value = ''
  try {
    await userStore.login(form.email, form.password)
    ElMessage.success('登录成功')
    router.push(userStore.isPortalUser ? '/support' : '/')
  } catch (error) {
    loginError.value = error?.response?.data?.detail || '邮箱或密码错误，请检查后重试。'
  } finally {
    loading.value = false
  }
}

function goPublicSupport() {
  router.push('/support/xinghuan-smart-20260513084407')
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
    radial-gradient(circle at 20% 20%, rgba(66, 207, 255, 0.18), transparent 34%),
    radial-gradient(circle at 82% 22%, rgba(92, 112, 255, 0.22), transparent 30%),
    linear-gradient(145deg, #04101f 0%, #07192f 38%, #0b2446 100%);
}

.auth-panel {
  width: min(1080px, 100%);
  min-height: 680px;
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  border-radius: 28px;
  overflow: hidden;
  border: 1px solid rgba(107, 167, 255, 0.16);
  box-shadow: 0 36px 90px rgba(2, 9, 24, 0.46);
  backdrop-filter: blur(22px);
  background: rgba(5, 14, 31, 0.74);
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
  font-size: 42px;
  line-height: 1.1;
  color: #f4f8ff;
}

.auth-hero p {
  margin: 0;
  max-width: 440px;
  color: rgba(214, 228, 255, 0.74);
  line-height: 1.8;
}

.auth-metrics {
  display: flex;
  gap: 12px;
  margin-top: 10px;
}

.auth-metric {
  min-width: 150px;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px solid rgba(126, 161, 255, 0.14);
  background: rgba(9, 18, 40, 0.58);
}

.auth-metric span {
  display: block;
  color: rgba(176, 194, 230, 0.72);
  font-size: 12px;
  margin-bottom: 8px;
}

.auth-metric strong {
  color: #f4f8ff;
  font-size: 18px;
}

.auth-card {
  padding: 54px 44px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: rgba(244, 248, 255, 0.98);
}

.auth-card-copy {
  margin-bottom: 28px;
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

.auth-error {
  margin: -8px 0 14px;
  padding: 10px 12px;
  border-radius: 12px;
  color: #b42318;
  background: rgba(254, 228, 226, 0.92);
  border: 1px solid rgba(253, 162, 155, 0.7);
  font-size: 13px;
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

.public-support-card {
  margin-top: 22px;
  padding: 16px;
  border-radius: 18px;
  border: 1px solid rgba(66, 153, 225, 0.18);
  background: linear-gradient(135deg, rgba(35, 119, 255, 0.08), rgba(85, 214, 255, 0.12));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.public-support-card span {
  display: block;
  color: #60708f;
  font-size: 12px;
  margin-bottom: 4px;
}

.public-support-card strong {
  color: #0b1731;
  font-size: 15px;
}
</style>
