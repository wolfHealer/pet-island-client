<script setup lang="ts">
import { computed, ref } from 'vue'
import { onHide, onLoad, onUnload } from '@dcloudio/uni-app'
import {
  getVoiceStatus,
  joinVoiceRoom,
  leaveVoiceRoom,
  muteVoice,
  reportVoiceSpeaking,
  setVoiceMode,
  switchVoiceRole
} from '@/api/voice'
import { useAuthStore } from '@/stores/auth'
import { usePartyStore } from '@/stores/party'
import { PartySocket } from '@/utils/party-socket'
import { parsePartyId } from '@/utils/party'
import type { PartySocketEvent } from '@/types/party'
import type { VoiceMemberBrief, VoiceMode, VoiceRole, VoiceStatus } from '@/types/voice'

const authStore = useAuthStore()
const partyStore = usePartyStore()
const partyId = ref(0)
const joined = ref(false)
const joining = ref(false)
const status = ref<VoiceStatus | null>(null)
const myRole = ref<VoiceRole>('listener')
const muted = ref(false)
const speaking = ref(false)
const pttHolding = ref(false)
let socket: PartySocket | null = null
let speakingTimer: ReturnType<typeof setTimeout> | null = null

const isCreator = computed(() => partyStore.current?.creator_id === authStore.user?.id)
const myUserId = computed(() => authStore.user?.id)
const mode = computed(() => status.value?.mode || 'ptt')
const speakers = computed(() => status.value?.speakers || [])
const listeners = computed(() => status.value?.listeners || [])

onLoad(async (query) => {
  partyId.value = parsePartyId(query)
  if (!partyId.value) return
  if (!partyStore.current || partyStore.current.id !== partyId.value) {
    await partyStore.fetchDetail(partyId.value).catch(() => {})
  }
  await refreshStatus()
  socket = new PartySocket(partyId.value, onSocketEvent)
  socket.connect()
})

onHide(() => {
  stopSpeaking(true)
})
onUnload(async () => {
  stopSpeaking(true)
  closeSocket()
  if (joined.value) {
    await leaveVoiceRoom(partyId.value).catch(() => {})
  }
})

function closeSocket() {
  socket?.close()
  socket = null
}

async function refreshStatus() {
  try {
    status.value = await getVoiceStatus(partyId.value)
    const mine = [...(status.value.speakers || []), ...(status.value.listeners || [])].find(
      (item) => item.user_id === myUserId.value
    )
    if (mine) {
      joined.value = true
      myRole.value = speakers.value.some((item) => item.user_id === myUserId.value) ? 'speaker' : 'listener'
      speaking.value = !!mine.is_speaking
    }
  } catch {
    // handled
  }
}

function onSocketEvent(event: PartySocketEvent) {
  if (event.event === 'voice_member_joined') {
    refreshStatus()
    return
  }
  if (event.event === 'voice_member_left') {
    if (status.value) {
      status.value.speakers = speakers.value.filter((item) => item.user_id !== event.user_id)
      status.value.listeners = listeners.value.filter((item) => item.user_id !== event.user_id)
      status.value.total_members = Math.max((status.value.total_members || 1) - 1, 0)
      status.value.speaker_count = status.value.speakers.length
    }
    return
  }
  if (event.event === 'voice_role_changed') {
    refreshStatus()
    if (event.user_id === myUserId.value) myRole.value = event.role
    return
  }
  if (event.event === 'voice_mute_changed' && event.user_id === myUserId.value) {
    muted.value = event.muted
    if (event.muted) speaking.value = false
    return
  }
  if (event.event === 'voice_mode_changed' && status.value) {
    status.value.mode = event.mode
    return
  }
  if (event.event === 'speaking_state' && status.value) {
    const target = speakers.value.find((item) => item.user_id === event.user_id)
    if (target) {
      target.is_speaking = event.is_speaking
      target.speaking_volume = event.volume
    }
    if (event.user_id === myUserId.value) speaking.value = event.is_speaking
  }
}

async function onJoin() {
  if (joining.value) return
  joining.value = true
  try {
    const res = await joinVoiceRoom(partyId.value)
    joined.value = true
    myRole.value = 'listener'
    muted.value = false
    status.value = {
      room_id: res.room_id,
      status: 'active',
      mode: res.mode,
      total_members: res.members.length,
      speaker_count: res.current_speakers,
      max_speakers: res.max_speakers,
      speakers: res.members.filter((item) => item.role === 'speaker'),
      listeners: res.members.filter((item) => item.role !== 'speaker')
    }
  } catch {
    // handled
  } finally {
    joining.value = false
  }
}

async function onLeave() {
  stopSpeaking(true)
  await leaveVoiceRoom(partyId.value).catch(() => {})
  joined.value = false
  myRole.value = 'listener'
  speaking.value = false
  await refreshStatus()
}

async function onSwitchRole() {
  const next: VoiceRole = myRole.value === 'speaker' ? 'listener' : 'speaker'
  try {
    const res = await switchVoiceRole(partyId.value, next)
    myRole.value = res.role
    if (res.role === 'listener') stopSpeaking(true)
    await refreshStatus()
  } catch {
    // 麦位满 2006 等由 request 提示
  }
}

async function onMute() {
  const next = !muted.value
  await muteVoice(partyId.value, next)
  muted.value = next
  if (next) stopSpeaking(true)
}

async function onMode(next: VoiceMode) {
  if (!isCreator.value) return
  const res = await setVoiceMode(partyId.value, next)
  if (status.value) status.value.mode = res.mode
}

async function startSpeaking() {
  if (!joined.value || myRole.value !== 'speaker' || muted.value) return
  pttHolding.value = true
  speaking.value = true
  await reportVoiceSpeaking(partyId.value, true, 80).catch(() => {})
}

function stopSpeaking(force = false) {
  if (!pttHolding.value && !force && mode.value === 'ptt') return
  pttHolding.value = false
  if (!speaking.value && !force) return
  speaking.value = false
  if (speakingTimer) clearTimeout(speakingTimer)
  speakingTimer = setTimeout(() => {
    reportVoiceSpeaking(partyId.value, false, 0).catch(() => {})
  }, 80)
}

function onFreeTalk() {
  if (mode.value !== 'free' || myRole.value !== 'speaker' || muted.value) return
  if (speaking.value) stopSpeaking(true)
  else startSpeaking()
}

function avatarOf(item: VoiceMemberBrief) {
  return item.avatar_url || '/static/default-avatar.png'
}
</script>

<template>
  <view class="page voice">
    <view class="hero">
      <text class="hero__title">语音房间</text>
      <text class="hero__desc">
        {{ mode === 'ptt' ? '按键说话' : '自由麦' }} ·
        {{ status?.speaker_count || 0 }}/{{ status?.max_speakers || 10 }} 麦位 ·
        {{ status?.total_members || 0 }} 人在房
      </text>
      <text class="hero__tip">麦位波纹走业务状态；声网 Token 为 mock，接入 App Certificate 后即可真麦</text>
      <view v-if="isCreator && joined" class="modes">
        <text :class="{ active: mode === 'ptt' }" @tap="onMode('ptt')">PTT</text>
        <text :class="{ active: mode === 'free' }" @tap="onMode('free')">自由麦</text>
      </view>
    </view>

    <view class="section">
      <text class="section__title">发言中</text>
      <view class="avatars">
        <view v-for="item in speakers" :key="item.user_id" class="person" :class="{ speaking: item.is_speaking }">
          <image :src="avatarOf(item)" mode="aspectFill" />
          <text>{{ item.nickname || '宠友' }}{{ item.is_muted ? ' · 静音' : '' }}</text>
        </view>
        <text v-if="!speakers.length" class="empty">暂无上麦</text>
      </view>
    </view>

    <view class="section">
      <text class="section__title">听众</text>
      <view class="avatars">
        <view v-for="item in listeners" :key="item.user_id" class="person">
          <image :src="avatarOf(item)" mode="aspectFill" />
          <text>{{ item.nickname || '宠友' }}</text>
        </view>
        <text v-if="!listeners.length" class="empty">暂无听众</text>
      </view>
    </view>

    <view class="dock safe-bottom">
      <template v-if="!joined">
        <view class="btn primary" @tap="onJoin">{{ joining ? '加入中...' : '加入语音' }}</view>
      </template>
      <template v-else>
        <view class="btn ghost" @tap="onSwitchRole">{{ myRole === 'speaker' ? '下麦' : '上麦' }}</view>
        <view class="btn ghost" @tap="onMute">{{ muted ? '取消静音' : '静音' }}</view>
        <view
          v-if="myRole === 'speaker' && mode === 'ptt'"
          class="btn primary hold"
          :class="{ on: pttHolding }"
          @touchstart.prevent="startSpeaking"
          @touchend.prevent="stopSpeaking(true)"
          @touchcancel.prevent="stopSpeaking(true)"
        >
          {{ pttHolding ? '松开发言' : '按住说话' }}
        </view>
        <view
          v-else-if="myRole === 'speaker'"
          class="btn primary"
          :class="{ on: speaking }"
          @tap="onFreeTalk"
        >
          {{ speaking ? '停止发言' : '开始发言' }}
        </view>
        <view class="btn danger" @tap="onLeave">离开</view>
      </template>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.voice {
  padding-bottom: 180rpx;
}

.hero {
  padding: 36rpx 32rpx;
  color: #fff;
  background: linear-gradient(135deg, #43a047, #66bb6a);

  &__title {
    display: block;
    font-size: 36rpx;
    font-weight: 700;
  }

  &__desc {
    display: block;
    margin-top: 8rpx;
    font-size: 24rpx;
    opacity: 0.92;
  }

  &__tip {
    display: block;
    margin-top: 10rpx;
    font-size: 20rpx;
    opacity: 0.75;
  }
}

.modes {
  display: flex;
  gap: 12rpx;
  margin-top: 18rpx;

  text {
    padding: 8rpx 18rpx;
    border: 1rpx solid rgba(255, 255, 255, 0.5);
    border-radius: 20rpx;
    font-size: 22rpx;

    &.active {
      background: #fff;
      color: $primary;
    }
  }
}

.section {
  margin: 20rpx 28rpx 0;
  padding: 24rpx;
  background: $white;
  border-radius: $card-radius;

  &__title {
    display: block;
    font-size: 28rpx;
    font-weight: 600;
    margin-bottom: 16rpx;
  }
}

.avatars {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.person {
  width: 120rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  font-size: 22rpx;
  color: $text-secondary;

  image {
    width: 88rpx;
    height: 88rpx;
    border-radius: 50%;
    background: #eee;
  }

  &.speaking image {
    animation: ripple 1.2s ease-out infinite;
  }
}

.empty {
  color: $text-placeholder;
  font-size: 24rpx;
}

.dock {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  gap: 12rpx;
  padding: 16rpx 20rpx;
  background: $white;
  overflow-x: auto;
}

.btn {
  min-width: 140rpx;
  height: 72rpx;
  padding: 0 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 36rpx;
  font-size: 24rpx;
  white-space: nowrap;

  &.primary {
    color: #fff;
    background: $primary;
  }

  &.ghost {
    color: $primary;
    border: 1rpx solid $primary;
  }

  &.danger {
    color: $danger;
    border: 1rpx solid $danger;
  }

  &.on,
  &.hold.on {
    background: #2e7d32;
  }
}

@keyframes ripple {
  0% {
    box-shadow: 0 0 0 0 rgba(76, 175, 80, 0.5);
  }
  100% {
    box-shadow: 0 0 0 18rpx rgba(76, 175, 80, 0);
  }
}
</style>
