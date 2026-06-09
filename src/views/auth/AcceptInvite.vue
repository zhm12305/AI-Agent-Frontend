<template>
  <div class="auth-shell">
    <section class="auth-panel">
      <div class="auth-hero">
        <div class="auth-badge">Team Access</div>
        <el-icon :size="42" class="auth-icon"><ChatDotRound /></el-icon>
        <h1>接受团队邀请</h1>
        <p>完成身份设置后即可加入工作区，开始参与会话协同、工单处理与知识运营。</p>
      </div>

      <div class="auth-card">
        <div class="auth-card-copy">
          <h2>加入团队</h2>
          <p>设置姓名和登录密码，完成邀请激活。</p>
        </div>
        <el-form ref="formRef" :model="form" :rules="rules" @submit.prevent="handleAccept" label-position="top">
          <el-form-item label="您的姓名" prop="name">
            <el-input v-model="form.name" placeholder="请输入姓名" size="large" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input v-model="form.password" type="password" placeholder="至少6位密码" size="large" show-password />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="large" :loading="loading" native-type="submit" class="auth-submit">加入团队</el-button>
          </el-form-item>
        </el-form>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { authApi } from '@/api/modules'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const formRef = ref()
const loading = ref(false)

const form = reactive({ name: '', password: '' })
const rules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  password: [{ required: true, min: 6, message: '密码至少6位', trigger: 'blur' }],
}

async function handleAccept() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    const data = await authApi.acceptInvitation({
      token: route.params.token,
      name: form.name,
      password: form.password,
    })
    userStore.setAuth(data)
    ElMessage.success('加入成功')
    router.push('/')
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
    radial-gradient(circle at 16% 20%, rgba(84, 223, 255, 0.18), transparent 30%),
    radial-gradient(circle at 82% 18%, rgba(124, 108, 255, 0.22), transparent 26%),
    linear-gradient(145deg, #04101f 0%, #07192f 38%, #0b2446 100%);
}

.auth-panel {
  width: min(980px, 100%);
  min-height: 600px;
  display: grid;
  grid-template-columns: 1fr 0.9fr;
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
  font-size: 38px;
  line-height: 1.15;
  color: #f4f8ff;
}

.auth-hero p {
  margin: 0;
  max-width: 420px;
  color: rgba(214, 228, 255, 0.74);
  line-height: 1.8;
}

.auth-card {
  padding: 42px 44px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: rgba(244, 248, 255, 0.98);
}

.auth-card-copy {
  margin-bottom: 24px;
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
</style>
