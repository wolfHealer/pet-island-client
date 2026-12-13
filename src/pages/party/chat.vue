<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { deletePartyMessage, getPartyMessages, sendPartyMessage } from '@/api/party'
import { uploadFile } from '@/api/request'
import { useAuthStore } from '@/stores/auth'
import { usePartyStore } from '@/stores/party'
import { canPartyChat } from '@/utils/party'
import { chooseAndCompressImage } from '@/utils/platform'
import { PartySocket } from '@/utils/party-socket'
import type { PartyMessage, PartySocketEvent } from '@/types/party'

const authStore = useAuthStore()
const partyStore = usePartyStore()
const partyId = ref(0)
const messages = ref<PartyMessage[]>([])
const input = ref('')
const sending = ref(false)
const connected = ref(false)
const scrollInto = ref('')
let socket: PartySocket | null = null

onLoad(async (query) => {
  partyId.value = Number(query?.id)
  if (!partyId.value) return
  if (!partyStore.current || partyStore.current.id !== partyId.value) {
    await partyStore.fetchDetail(partyId.value).catch(() => {})
  }
  try {
    const result = await getPartyMessages(partyId.value)
    messages.value = result.items || []
    await scrollToBottom()
  } catch {
    // request handles message
  }

  socket = new PartySocket(partyId.value, onSocketEvent, (value) => {
    connected.value = value
  })
  socket.connect()
})

onUnload(() => {
  socket?.close()
  socket = null
})

function onSocketEvent(event: PartySocketEvent) {
  if (event.event === 'chat') {
    if (!messages.value.some((item) => item.id === event.id)) {
      messages.value.push(event)
      scrollToBottom()
    }
  } else if (event.event === 'error') {
    uni.showToast({ title: event.message, icon: 'none' })
  }
}

async function scrollToBottom() {
  await nextTick()
  const last = messages.value[messages.value.length - 1]
  scrollInto.value = last ? `party-message-${last.id}` : ''
}

function canDelete(message: PartyMessage) {
  const myId = authStore.user?.id
  const isCreator = partyStore.current?.creator_id === myId
  if (message.msg_type === 'system' || !message.user_id) return isCreator
  return isCreator || message.user_id === myId
}

function onDelete(message: PartyMessage) {
  if (!canDelete(message)) return
  uni.showModal({
    title: '删除这条消息？',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await deletePartyMessage(partyId.value, message.id)
        messages.value = messages.value.filter((item) => item.id !== message.id)
      } catch {
        // handled
      }
    }
  })
}

async function sendText() {
  if (!canPartyChat(partyStore.current?.my_status)) {
    uni.showToast({ title: '参加后才能发言', icon: 'none' })
    return
  }
  const content = input.value.trim()
  if (!content || sending.value) return
  sending.value = true
  try {
    if (connected.value) {
      socket?.send({ event: 'chat', content, msg_type: 'text' })
    } else {
      await sendPartyMessage(partyId.value, content, 'text')
      await reloadLatest()
    }
    input.value = ''
  } catch {
    // request handles message
  } finally {
    sending.value = false
  }
}

async function sendImage() {
  if (!canPartyChat(partyStore.current?.my_status)) {
    uni.showToast({ title: '参加后才能发言', icon: 'none' })
    return
  }
  if (sending.value) return
  sending.value = true
  try {
    const paths = await chooseAndCompressImage(1)
    uni.showLoading({ title: '上传中...', mask: true })
    const result = await uploadFile(paths[0], { type: 'party_image' })
    if (connected.value) {
      socket?.send({ event: 'chat', content: result.url, msg_type: 'image' })
    } else {
      await sendPartyMessage(partyId.value, result.url, 'image')
      await reloadLatest()
    }
  } catch {
    // handled
  } finally {
    uni.hideLoading()
    sending.value = false
  }
}

async function reloadLatest() {
  const lastId = messages.value[messages.value.length - 1]?.id || 0
  const result = await getPartyMessages(partyId.value, lastId)
  messages.value.push(...result.items.filter((item) => !messages.value.some((m) => m.id === item.id)))
  await scrollToBottom()
}

function preview(url: string) {
  uni.previewImage({ urls: [url], current: url })
}

function playVoice(url: string) {
  const audio = uni.createInnerAudioContext()
  audio.src = url
  audio.play()
}
</script>

<template>
  <view class="page chat">
    <view class="state">{{ connected ? '实时大厅已连接' : '连接中，消息将通过 REST 发送' }}</view>
    <scroll-view
      class="messages"
      scroll-y
      :scroll-into-view="scrollInto"
      :scroll-with-animation="true"
    >
      <view
        v-for="message in messages"
        :id="`party-message-${message.id}`"
        :key="message.id"
        class="message"
        :class="{
          mine: message.user_id === authStore.user?.id,
          system: message.msg_type === 'system' || !message.user_id
        }"
        @longpress="onDelete(message)"
      >
        <text v-if="message.msg_type !== 'system' && message.user_id" class="message__name">
          {{ message.nickname || '宠友' }}
        </text>
        <view class="message__bubble">
          <image
            v-if="message.msg_type === 'image'"
            class="message__image"
            :src="message.content"
            mode="aspectFill"
            @tap="preview(message.content)"
          />
          <view
            v-else-if="message.msg_type === 'voice'"
            class="message__voice"
            @tap="playVoice(message.content)"
          >
            ▶ 语音消息
          </view>
          <text v-else>{{ message.content }}</text>
        </view>
      </view>
    </scroll-view>

    <view class="composer safe-bottom">
      <view class="composer__tool" @tap="sendImage">
        <u-icon name="photo" size="23" color="#666" />
      </view>
      <input
        v-model="input"
        class="composer__input"
        maxlength="2000"
        confirm-type="send"
        placeholder="和大家聊聊..."
        @confirm="sendText"
      />
      <view class="composer__send" :class="{ disabled: sending }" @tap="sendText">发送</view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.chat {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.state {
  padding: 10rpx;
  color: $text-placeholder;
  background: #fffbe6;
  text-align: center;
  font-size: 21rpx;
}

.messages {
  flex: 1;
  padding: 22rpx 24rpx;
  box-sizing: border-box;
  overflow: hidden;
}

.message {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin-bottom: 22rpx;

  &.mine {
    align-items: flex-end;

    .message__bubble {
      color: #fff;
      background: $primary;
    }
  }

  &.system {
    align-items: center;

    .message__bubble {
      padding: 7rpx 14rpx;
      color: $text-placeholder;
      background: rgba(0, 0, 0, 0.05);
      font-size: 21rpx;
    }
  }

  &__name {
    margin: 0 8rpx 7rpx;
    color: $text-placeholder;
    font-size: 21rpx;
  }

  &__bubble {
    max-width: 75%;
    padding: 17rpx 20rpx;
    background: $white;
    border-radius: 18rpx;
    font-size: 27rpx;
    line-height: 1.5;
    word-break: break-word;
  }

  &__image {
    width: 300rpx;
    height: 240rpx;
    border-radius: 12rpx;
  }

  &__voice {
    min-width: 180rpx;
  }
}

.composer {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 14rpx 20rpx;
  background: $white;
  border-top: 1rpx solid $border-color;

  &__tool {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 62rpx;
    height: 62rpx;
  }

  &__input {
    flex: 1;
    height: 68rpx;
    padding: 0 24rpx;
    background: $bg-color;
    border-radius: 34rpx;
    font-size: 27rpx;
  }

  &__send {
    padding: 14rpx 20rpx;
    color: #fff;
    background: $primary;
    border-radius: 28rpx;
    font-size: 25rpx;

    &.disabled {
      opacity: 0.55;
    }
  }
}
</style>
