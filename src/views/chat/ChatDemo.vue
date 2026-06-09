<template>
  <div class="chat-demo-page">
    <div class="chat-demo-shell">
      <div class="chat-demo-side">
        <div class="demo-side-top">
          <div class="demo-badge">LIVE SUPPORT PORTAL</div>
          <el-button class="back-console-btn" @click="goBackToConsole">返回管理后台</el-button>
        </div>
        <h2>把知识库问答、人工兜底和工单闭环放进同一个客服入口。</h2>
        <p>
          这里不是单纯的聊天窗，而是和后台同一套 LangGraph + LangChain 工作流联动的访客接待入口。
        </p>
        <div class="demo-visitor-card">
          <div class="demo-visitor-title">访客身份模拟</div>
          <p>这里模拟的是企业外部用户，不是后台成员自己。</p>
          <el-input v-model="visitorProfile.name" placeholder="访客昵称，例如：王小明" />
          <el-input v-model="visitorProfile.email" placeholder="访客邮箱，可选" />
        </div>
        <div class="demo-side-metrics">
          <div class="demo-metric">
            <span>接待模式</span>
            <strong>AI 首接待</strong>
          </div>
          <div class="demo-metric">
            <span>高风险处理</span>
            <strong>人工审核</strong>
          </div>
          <div class="demo-metric">
            <span>知识来源</span>
            <strong>知识库命中</strong>
          </div>
        </div>
      </div>

      <div class="chat-container">
        <div class="chat-header">
          <div class="chat-header-mark">
            <el-icon :size="18"><ChatDotRound /></el-icon>
          </div>
          <div>
            <div class="chat-header-title">AI 智能客服</div>
            <div class="chat-header-subtitle">Knowledge-assisted support console</div>
          </div>
        </div>

        <div class="chat-messages" ref="msgContainer">
          <div class="message-item assistant">
            <div class="message-bubble">
              您好，我是智能客服。您可以直接咨询产品能力、工单流程、知识库和通知渠道等问题。
            </div>
          </div>
          <div v-for="msg in messages" :key="msg.id || msg.tempId" :class="['message-item', msg.role]">
            <div class="message-bubble">
              <div v-html="renderContent(msg.content)"></div>
              <div v-if="msg.sources" class="message-sources">
                <div><strong>参考来源</strong></div>
                <div v-for="(s, i) in parseSources(msg.sources)" :key="i" class="source-item">
                  {{ s.doc_name }} · {{ (s.score * 100).toFixed(0) }}%
                </div>
              </div>
              <div v-if="msg.role === 'assistant' && (msg.confidence != null || msg.kb_hit)" class="message-meta">
                <span>置信度 {{ (msg.confidence * 100).toFixed(0) }}%</span>
                <span v-if="msg.kb_hit" class="meta-kb-hit">
                  <el-icon :size="12"><CircleCheck /></el-icon>
                  命中知识库
                </span>
              </div>
            </div>
          </div>
          <div v-if="thinking" class="message-item assistant">
            <div class="message-bubble thinking-bubble">
              <span class="typing-indicator">AI 正在分析当前问题<span class="dots">...</span></span>
            </div>
          </div>
        </div>

        <div class="chat-input-area">
          <el-input
            v-model="inputText"
            placeholder="输入问题，例如：支持上传哪些文档格式？"
            @keyup.enter="send"
            :disabled="thinking"
          />
          <el-button type="primary" @click="send" :loading="thinking" :icon="Promotion">发送</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { chatApi } from '@/api/modules'
import { marked } from 'marked'
import { Promotion, CircleCheck, ChatDotRound } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const messages = ref([])
const inputText = ref('')
const thinking = ref(false)
const conversationId = ref(null)
const msgContainer = ref()
const router = useRouter()
const userStore = useUserStore()
const visitorProfile = ref({
  name: '演示访客',
  email: '',
})

const renderContent = (c) => marked.parse(c || '', { breaks: true })
function parseSources(s) { try { return JSON.parse(s) } catch { return [] } }

function scrollBottom() {
  nextTick(() => { if (msgContainer.value) msgContainer.value.scrollTop = msgContainer.value.scrollHeight })
}

function goBackToConsole() {
  if (userStore.isPortalUser) {
    router.push('/support')
    return
  }
  router.push('/')
}

async function send() {
  const text = inputText.value.trim()
  if (!text || thinking.value) return
  inputText.value = ''

  messages.value.push({ tempId: Date.now(), role: 'user', content: text })
  scrollBottom()
  thinking.value = true

  try {
    const res = await chatApi.sendDemo({
      message: text,
      conversation_id: conversationId.value,
      visitor_name: visitorProfile.value.name,
      visitor_email: visitorProfile.value.email || undefined,
      stream: false,
    })
    conversationId.value = res.conversation_id
    messages.value.push(res.message)
  } catch {
    messages.value.push({ tempId: Date.now() + 1, role: 'system', content: '抱歉，发送失败，请稍后重试。' })
  }
  thinking.value = false
  scrollBottom()
}
</script>

<style scoped lang="scss">
.chat-demo-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
  background:
    radial-gradient(circle at 8% 10%, rgba(79, 124, 255, 0.26), transparent 22%),
    radial-gradient(circle at 88% 18%, rgba(99, 230, 255, 0.18), transparent 24%),
    linear-gradient(145deg, #05101a 0%, #081b2a 48%, #06131f 100%);
}

.chat-demo-shell {
  width: min(1180px, 100%);
  display: flex;
  gap: 28px;
  align-items: stretch;
}

.chat-demo-side {
  flex: 0 0 360px;
  padding: 30px;
  border-radius: 30px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: linear-gradient(180deg, rgba(10, 25, 39, 0.92), rgba(7, 19, 31, 0.88));
  box-shadow: 0 28px 80px rgba(2, 9, 16, 0.42);
  color: #ecf5ff;
  display: flex;
  flex-direction: column;

  h2 {
    margin: 22px 0 14px;
    font-size: 40px;
    line-height: 1.08;
    letter-spacing: -0.04em;
  }

  p {
    color: #8fa8c1;
    line-height: 1.8;
  }
}

.demo-badge {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 10px 16px;
  border-radius: 999px;
  background: rgba(79, 124, 255, 0.18);
  color: #bfd1ff;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.demo-side-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.back-console-btn {
  border-radius: 14px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.06));
  color: #dce9f8;
}

.demo-side-metrics {
  margin-top: auto;
  display: grid;
  gap: 12px;
}

.demo-visitor-card {
  margin-top: 18px;
  padding: 18px;
  border-radius: 22px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.04));
  border: 1px solid rgba(148, 163, 184, 0.14);

  p {
    margin: 6px 0 14px;
    font-size: 13px;
    line-height: 1.7;
  }

  :deep(.el-input__wrapper) {
    margin-top: 10px;
    min-height: 44px;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(232, 240, 251, 0.88));
    border-radius: 16px;
  }
}

.demo-visitor-title {
  color: #eef6ff;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.demo-metric {
  padding: 16px 18px;
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.04));
  border: 1px solid rgba(148, 163, 184, 0.12);

  span {
    display: block;
    font-size: 12px;
    color: #7f98b3;
    margin-bottom: 6px;
  }

  strong {
    font-size: 18px;
    color: #f5f9ff;
  }
}

.chat-container {
  flex: 1;
  min-height: 720px;
  border-radius: 30px;
  background: linear-gradient(180deg, rgba(9, 23, 37, 0.92), rgba(7, 19, 31, 0.9));
  box-shadow: 0 28px 80px rgba(2, 9, 16, 0.42);
  border: 1px solid rgba(148, 163, 184, 0.16);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.chat-header {
  padding: 22px 24px;
  display: flex;
  align-items: center;
  gap: 14px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
  background: linear-gradient(90deg, rgba(79, 124, 255, 0.22), rgba(99, 230, 255, 0.08));
}

.chat-header-mark {
  width: 42px;
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(79, 124, 255, 0.92), rgba(99, 230, 255, 0.78));
  color: #05101a;
  box-shadow: 0 16px 30px rgba(79, 124, 255, 0.25);
}

.chat-header-title {
  color: #eef6ff;
  font-size: 18px;
  font-weight: 700;
}

.chat-header-subtitle {
  margin-top: 4px;
  color: #86a0bb;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.chat-messages {
  flex: 1;
  padding: 22px;
  background:
    radial-gradient(circle at top right, rgba(79, 124, 255, 0.08), transparent 24%),
    linear-gradient(180deg, rgba(9, 23, 37, 0.82), rgba(7, 19, 31, 0.94));
}

.chat-input-area {
  padding: 18px 22px 22px;
  border-top: 1px solid rgba(148, 163, 184, 0.1);
  display: flex;
  gap: 12px;
  background: rgba(6, 18, 28, 0.88);

  :deep(.el-input__wrapper) {
    min-height: 46px;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(232, 240, 251, 0.86));
    border-radius: 16px;
  }

  :deep(.el-button) {
    min-height: 46px;
    padding-inline: 18px;
    border-radius: 16px;
    border: none;
    background: linear-gradient(135deg, #4f7cff, #63e6ff);
    color: #06131f;
    font-weight: 700;
    box-shadow: 0 14px 28px rgba(79, 124, 255, 0.18);
  }
}

.thinking-bubble {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.9), rgba(233, 241, 252, 0.84)) !important;
}

.meta-kb-hit {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #0d8f63;
}

.typing-indicator {
  color: #627b94;
  font-size: 13px;
  .dots { animation: blink 1.4s infinite; }
}
@keyframes blink { 0%, 20% { opacity: 0; } 50% { opacity: 1; } 100% { opacity: 0; } }

@media (max-width: 1080px) {
  .chat-demo-shell {
    flex-direction: column;
  }

  .chat-demo-side {
    flex-basis: auto;
  }

  .chat-container {
    min-height: 640px;
  }
}
</style>
