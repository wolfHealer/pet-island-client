<script setup lang="ts">
import { ref, nextTick } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { sendChat, createChatSession, analyzeImage } from '@/api/ai'
import { useAppStore } from '@/stores/app'
import { requireLogin } from '@/utils/permission'
import { chooseAndCompressImage } from '@/utils/platform'
import type { Message } from '@/types'

const appStore = useAppStore()
const messages = ref<Message[]>([
  {
    role: 'ai',
    content: '正在读取你的宠物档案…'
  }
])
const input = ref('')
const sessionId = ref(0)
const petId = ref<number | undefined>()
const sending = ref(false)
const scrollInto = ref('')

onLoad(async (query) => {
  if (!requireLogin('/pages/ai/chat')) return
  if (query?.petId) petId.value = Number(query.petId)
  try {
    const res = await createChatSession(petId.value, '健康咨询')
    sessionId.value = res.id
    if (res.briefing) {
      messages.value = [{ role: 'ai', content: res.briefing }]
    }
  } catch {
    uni.showToast({ title: '创建会话失败', icon: 'none' })
  }
})

async function scrollToBottom() {
  await nextTick()
  scrollInto.value = 'msg-' + (messages.value.length - 1)
}

async function onSend() {
  const content = input.value.trim()
  if (!content || sending.value || !sessionId.value) return

  messages.value.push({ role: 'user', content })
  input.value = ''
  await scrollToBottom()

  sending.value = true
  try {
    const res = await sendChat({
      sessionId: sessionId.value,
      message: content
    })
    messages.value.push({ role: 'ai', content: res.answer || '暂时无法回答，请稍后再试。' })
  } catch {
    messages.value.push({
      role: 'ai',
      content: '网络异常或服务暂不可用，请稍后重试。'
    })
  } finally {
    sending.value = false
    await scrollToBottom()
  }
}

async function onUploadImage() {
  try {
    const paths = await chooseAndCompressImage(1)
    sending.value = true
    const result = await analyzeImage(paths[0], petId.value)
    messages.value.push({ role: 'user', content: `[图片] ${result.image_url}` })
    messages.value.push({ role: 'ai', content: result.analysis })
    await scrollToBottom()
  } catch {
    // handled
  } finally {
    sending.value = false
  }
}

function goBack() {
  uni.navigateBack({ fail: () => uni.switchTab({ url: '/pages/index/index' }) })
}
</script>

<template>
  <view class="chat page">
    <view class="nav" :style="{ paddingTop: appStore.statusBarHeight + 'px' }">
      <view class="nav__inner">
        <view class="nav__back" @tap="goBack">
          <u-icon name="arrow-left" size="18" color="#1A1A1A" />
        </view>
        <text class="nav__title">AI 助手</text>
        <view class="nav__placeholder" />
      </view>
    </view>

    <scroll-view
      class="messages"
      scroll-y
      :scroll-into-view="scrollInto"
      :scroll-with-animation="true"
    >
      <view
        v-for="(msg, index) in messages"
        :id="'msg-' + index"
        :key="index"
        class="msg"
        :class="msg.role === 'user' ? 'user' : 'ai'"
      >
        <view class="msg__bubble">{{ msg.content }}</view>
      </view>
      <view v-if="sending" class="msg ai">
        <view class="msg__bubble typing">正在思考...</view>
      </view>
    </scroll-view>

    <view class="composer safe-bottom">
      <view class="composer__tools" @tap="onUploadImage">
        <u-icon name="photo" size="22" color="#666" />
      </view>
      <input
        v-model="input"
        class="composer__input"
        confirm-type="send"
        placeholder="描述宠物症状..."
        @confirm="onSend"
      />
      <view class="composer__send" :class="{ disabled: !input.trim() || sending }" @tap="onSend">
        发送
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.chat {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: $bg-color;
}

.nav {
  background: $white;
  border-bottom: 1rpx solid $border-color;

  &__inner {
    height: 88rpx;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 24rpx;
  }

  &__back,
  &__placeholder {
    width: 64rpx;
  }

  &__title {
    font-size: 32rpx;
    font-weight: 600;
  }
}

.messages {
  flex: 1;
  padding: 24rpx 24rpx 0;
  box-sizing: border-box;
  overflow: hidden;
}

.msg {
  display: flex;
  margin-bottom: 24rpx;

  &.user {
    justify-content: flex-end;

    .msg__bubble {
      background: $primary;
      color: #fff;
      border-radius: 24rpx 24rpx 8rpx 24rpx;
    }
  }

  &.ai {
    justify-content: flex-start;

    .msg__bubble {
      background: $white;
      color: $text-primary;
      border-radius: 24rpx 24rpx 24rpx 8rpx;
    }
  }

  &__bubble {
    max-width: 78%;
    padding: 20rpx 24rpx;
    font-size: 28rpx;
    line-height: 1.6;
    word-break: break-word;
  }
}

.typing {
  color: $text-placeholder !important;
}

.composer {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 16rpx 20rpx;
  background: $white;
  border-top: 1rpx solid $border-color;

  &__tools {
    width: 64rpx;
    height: 64rpx;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__input {
    flex: 1;
    height: 72rpx;
    background: $bg-color;
    border-radius: 36rpx;
    padding: 0 28rpx;
    font-size: 28rpx;
  }

  &__send {
    padding: 0 24rpx;
    height: 64rpx;
    border-radius: 32rpx;
    background: $primary;
    color: #fff;
    display: flex;
    align-items: center;
    font-size: 26rpx;

    &.disabled {
      opacity: 0.45;
    }
  }
}
</style>
