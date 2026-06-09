<template>
  <div class="support-portal-page">
    <section class="support-shell">
      <div class="support-side">
        <div class="support-badge">{{ isPublicPortal ? 'PUBLIC SUPPORT PORTAL' : 'USER SUPPORT PORTAL' }}</div>
        <h1>{{ isPublicPortal ? `${publicTenant?.name || '企业'}消费者客服入口` : '提交问题、继续沟通、跟踪自己的支持进度。' }}</h1>
        <p>
          {{ isPublicPortal
            ? '这里面向企业外部消费者，无需登录 AgentDesk。你可以直接咨询产品、订单、售后和投诉问题。'
            : '这里面向个人用户或客户账号，不进入企业后台，只查看自己提交的会话与工单。'
          }}
        </p>
        <div v-if="!isPublicPortal" class="support-profile">
          <div class="profile-label">当前登录</div>
          <div class="profile-name">{{ userStore.user?.name }}</div>
          <div class="profile-email">{{ userStore.user?.email }}</div>
          <el-button text class="profile-logout" @click="logout">退出登录</el-button>
        </div>

        <div v-else class="support-profile">
          <div class="profile-label">咨询企业</div>
          <div class="profile-name">{{ publicTenant?.name || tenantSlug }}</div>
          <div class="profile-email">企业标识：{{ tenantSlug }}</div>
          <div class="visitor-form">
            <el-input v-model="visitorName" placeholder="你的称呼，可选" />
            <el-input v-model="visitorEmail" placeholder="手机号或邮箱，可选" />
          </div>
        </div>

        <div v-if="!isPublicPortal" class="support-list-card">
          <div class="support-list-header">
            <span>我的最近会话</span>
            <el-button text @click="loadData">刷新</el-button>
          </div>
          <div class="support-list" v-loading="loadingConversations">
            <button
              v-for="item in conversations"
              :key="item.id"
              class="support-list-item"
              :class="{ active: conversationId === item.id }"
              @click="openConversation(item.id)"
            >
              <div class="item-title">{{ item.summary || '新会话' }}</div>
              <div class="item-meta">
                <span>{{ item.status }}</span>
                <span>{{ item.message_count }} 条消息</span>
              </div>
            </button>
            <div v-if="!conversations.length && !loadingConversations" class="empty-tip">暂无会话</div>
          </div>
        </div>

        <div v-if="!isPublicPortal" class="support-list-card">
          <div class="support-list-header">
            <span>我的工单</span>
          </div>
          <div class="ticket-list" v-loading="loadingTickets">
            <div v-for="ticket in tickets" :key="ticket.id" class="ticket-item">
              <div class="ticket-no">{{ ticket.ticket_number }}</div>
              <div class="ticket-title">{{ ticket.title }}</div>
              <div class="ticket-meta">
                <span>{{ ticket.status }}</span>
                <span>{{ ticket.priority }}</span>
              </div>
            </div>
            <div v-if="!tickets.length && !loadingTickets" class="empty-tip">暂无工单</div>
          </div>
        </div>
      </div>

      <div class="support-chat-card">
        <div class="support-chat-header">
          <div>
            <div class="chat-title">{{ portalTitle }}</div>
            <div class="chat-subtitle">
              {{ isPublicPortal
                ? '你的消息会进入该企业客服流程，普通问题由 AI 基于企业知识库回答，高风险问题转人工。'
                : '你的消息会进入企业支持流程，由 AI 或人工客服继续处理'
              }}
            </div>
          </div>
          <el-button text @click="resetConversation">新建会话</el-button>
        </div>

        <div class="chat-messages" ref="msgContainer">
          <div class="message-item assistant">
            <div class="message-bubble">
              {{ isPublicPortal
                ? `你好，这里是${publicTenant?.name || '企业'}客服中心。你无需登录，可以直接描述产品、订单或售后问题。`
                : '你好，这里是支持中心。你可以直接描述问题，我们会先由 AI 协助处理，必要时转人工跟进。'
              }}
            </div>
          </div>
          <div v-for="msg in messages" :key="msg.id || msg.tempId" :class="['message-item', msg.role]">
            <div class="message-bubble">
              <div v-html="renderContent(msg.content)"></div>
              <div v-if="msg.role === 'assistant' && (msg.confidence != null || msg.kb_hit)" class="message-meta">
                <span>置信度 {{ (msg.confidence * 100).toFixed(0) }}%</span>
                <span v-if="msg.kb_hit" class="meta-kb-hit">命中知识库</span>
              </div>
            </div>
          </div>
          <div v-if="thinking" class="message-item assistant">
            <div class="message-bubble thinking-bubble">正在分析你的问题...</div>
          </div>
        </div>

        <div class="chat-input-area">
          <el-input
            v-model="inputText"
            :placeholder="isPublicPortal ? '例如：星环 C1 摄像头连不上 Wi-Fi，应该怎么处理？' : '例如：我无法登录账号，或者我要咨询退款进度'"
            @keyup.enter="send"
            :disabled="thinking"
          />
          <el-button type="primary" @click="send" :loading="thinking" :icon="Promotion">发送</el-button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { marked } from 'marked'
import { Promotion } from '@element-plus/icons-vue'
import { chatApi, tenantApi, ticketApi } from '@/api/modules'
import { useUserStore } from '@/stores/user'
import { useRoute, useRouter } from 'vue-router'

const userStore = useUserStore()
const router = useRouter()
const route = useRoute()
const publicTenant = ref(null)
const conversations = ref([])
const tickets = ref([])
const loadingConversations = ref(false)
const loadingTickets = ref(false)
const messages = ref([])
const inputText = ref('')
const thinking = ref(false)
const conversationId = ref(null)
const msgContainer = ref()
const visitorName = ref(localStorage.getItem('public_support_visitor_name') || '')
const visitorEmail = ref(localStorage.getItem('public_support_visitor_email') || '')

const tenantSlug = computed(() => route.params.tenantSlug || route.query.tenant || '')
const isPublicPortal = computed(() => Boolean(tenantSlug.value))
const publicConversationKey = computed(() => `public_support_conversation_${tenantSlug.value}`)
const portalTitle = computed(() => {
  if (isPublicPortal.value) return `${publicTenant.value?.name || '企业'}客服中心`
  return '客户支持对话'
})

const renderContent = (content) => marked.parse(content || '', { breaks: true })

function scrollBottom() {
  nextTick(() => {
    if (msgContainer.value) msgContainer.value.scrollTop = msgContainer.value.scrollHeight
  })
}

async function loadConversations() {
  if (isPublicPortal.value) return
  loadingConversations.value = true
  try {
    const res = await chatApi.listConversations({ page: 1, page_size: 10 })
    conversations.value = res.items || []
  } finally {
    loadingConversations.value = false
  }
}

async function loadTickets() {
  if (isPublicPortal.value) return
  loadingTickets.value = true
  try {
    const res = await ticketApi.list({ page: 1, page_size: 10 })
    tickets.value = res.items || []
  } finally {
    loadingTickets.value = false
  }
}

async function loadConversationDetail(id) {
  const res = await chatApi.getConversation(id)
  messages.value = res.messages || []
  conversationId.value = id
  scrollBottom()
}

async function loadData() {
  if (isPublicPortal.value) return
  await Promise.all([loadConversations(), loadTickets()])
}

async function openConversation(id) {
  await loadConversationDetail(id)
}

function resetConversation() {
  conversationId.value = null
  messages.value = []
  if (isPublicPortal.value) {
    localStorage.removeItem(publicConversationKey.value)
  }
}

function logout() {
  userStore.logout()
  router.push('/login')
}

async function send() {
  const text = inputText.value.trim()
  if (!text || thinking.value) return
  inputText.value = ''
  if (isPublicPortal.value) {
    localStorage.setItem('public_support_visitor_name', visitorName.value.trim())
    localStorage.setItem('public_support_visitor_email', visitorEmail.value.trim())
  }
  messages.value.push({ tempId: Date.now(), role: 'user', content: text })
  scrollBottom()
  thinking.value = true
  try {
    const payload = {
      message: text,
      conversation_id: conversationId.value,
      visitor_name: isPublicPortal.value ? visitorName.value.trim() || '匿名消费者' : userStore.user?.name,
      visitor_email: isPublicPortal.value ? visitorEmail.value.trim() || undefined : userStore.user?.email,
      stream: false,
    }
    const res = isPublicPortal.value
      ? await chatApi.sendPublic(tenantSlug.value, payload)
      : await chatApi.sendAuth(payload)
    conversationId.value = res.conversation_id
    if (isPublicPortal.value) {
      localStorage.setItem(publicConversationKey.value, conversationId.value)
    }
    messages.value.push(res.message)
    await loadData()
  } catch {
    messages.value.push({ tempId: Date.now() + 1, role: 'system', content: '发送失败，请稍后重试。' })
  } finally {
    thinking.value = false
    scrollBottom()
  }
}

async function bootstrapPublicPortal() {
  publicTenant.value = await tenantApi.getPublic(tenantSlug.value)
  const savedConversationId = localStorage.getItem(publicConversationKey.value)
  if (!savedConversationId) return
  try {
    const publicMessages = await chatApi.getPublicMessages(tenantSlug.value, savedConversationId)
    conversationId.value = savedConversationId
    messages.value = publicMessages || []
    scrollBottom()
  } catch {
    localStorage.removeItem(publicConversationKey.value)
  }
}

onMounted(async () => {
  if (isPublicPortal.value) {
    await bootstrapPublicPortal()
  } else {
    await loadData()
  }
})
</script>

<style scoped lang="scss">
.support-portal-page {
  min-height: 100vh;
  padding: 28px;
  background:
    radial-gradient(circle at 16% 18%, rgba(79, 124, 255, 0.2), transparent 30%),
    radial-gradient(circle at 82% 20%, rgba(99, 230, 255, 0.12), transparent 26%),
    linear-gradient(145deg, #05101a 0%, #081b2a 48%, #06131f 100%);
}

.support-shell {
  display: grid;
  grid-template-columns: 360px 1fr;
  gap: 24px;
  min-height: calc(100vh - 56px);
}

.support-side,
.support-chat-card {
  border-radius: 28px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  box-shadow: 0 28px 80px rgba(2, 9, 16, 0.42);
}

.support-side {
  padding: 28px;
  background: linear-gradient(180deg, rgba(9, 23, 37, 0.92), rgba(7, 19, 31, 0.88));
  color: #eef6ff;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.support-badge {
  width: fit-content;
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(79, 124, 255, 0.18);
  color: #bfd1ff;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.support-side h1 {
  font-size: 34px;
  line-height: 1.12;
}

.support-side p {
  color: #90a7c0;
  line-height: 1.8;
}

.support-profile,
.support-list-card {
  padding: 18px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(148, 163, 184, 0.12);
}

.profile-label,
.support-list-header span {
  color: #8aa1ba;
  font-size: 12px;
}

.profile-name {
  margin-top: 8px;
  font-size: 20px;
  font-weight: 700;
}

.profile-email {
  margin-top: 6px;
  color: #c5d7ea;
  font-size: 13px;
}

.profile-logout {
  margin-top: 10px;
  padding-left: 0;
  color: #8fd8ff;
}

.visitor-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 14px;
}

.support-list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.support-list,
.ticket-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.support-list-item,
.ticket-item {
  width: 100%;
  text-align: left;
  padding: 12px 14px;
  border-radius: 18px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  background: rgba(255, 255, 255, 0.04);
  color: #eef6ff;
}

.support-list-item.active {
  border-color: rgba(99, 230, 255, 0.28);
  background: rgba(79, 124, 255, 0.12);
}

.item-title,
.ticket-title {
  font-weight: 700;
}

.item-meta,
.ticket-meta,
.ticket-no,
.empty-tip {
  margin-top: 6px;
  font-size: 12px;
  color: #8aa1ba;
}

.item-meta,
.ticket-meta {
  display: flex;
  justify-content: space-between;
}

.support-chat-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(9, 23, 37, 0.92), rgba(7, 19, 31, 0.9));
}

.support-chat-header {
  padding: 22px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
}

.chat-title {
  color: #eef6ff;
  font-size: 18px;
  font-weight: 700;
}

.chat-subtitle {
  margin-top: 6px;
  color: #86a0bb;
  font-size: 12px;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 22px;
}

.chat-input-area {
  padding: 18px 22px 22px;
  display: flex;
  gap: 12px;
  border-top: 1px solid rgba(148, 163, 184, 0.1);
}

.message-item {
  display: flex;
  margin-bottom: 14px;
}

.message-item.user {
  justify-content: flex-end;
}

.message-item.user .message-bubble {
  background: linear-gradient(135deg, #376dff 0%, #5fe0ff 100%);
  color: #fff;
}

.message-item.assistant .message-bubble {
  background: rgba(255, 255, 255, 0.9);
  color: #203247;
}

.message-item.system {
  justify-content: center;
}

.message-item.system .message-bubble {
  background: rgba(255, 224, 177, 0.92);
  color: #8a4b12;
}

.message-bubble {
  max-width: 70%;
  padding: 12px 16px;
  border-radius: 16px;
  line-height: 1.6;
}

.message-meta {
  margin-top: 8px;
  font-size: 12px;
  color: #60708f;
  display: flex;
  gap: 10px;
}

.meta-kb-hit {
  color: #0d8f63;
}

.thinking-bubble {
  background: rgba(255, 255, 255, 0.88) !important;
}

@media (max-width: 1080px) {
  .support-shell {
    grid-template-columns: 1fr;
  }
}
</style>
