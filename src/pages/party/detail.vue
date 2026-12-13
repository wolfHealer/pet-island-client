<script setup lang="ts">
import { computed, ref } from 'vue'
import { onHide, onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import {
  cancelParty,
  checkinParty,
  departParty,
  endParty,
  invitePartyUsers,
  joinParty,
  leaveParty,
  rejectParty
} from '@/api/party'
import { useAuthStore } from '@/stores/auth'
import { usePartyStore } from '@/stores/party'
import { getCurrentLocation } from '@/utils/location'
import { PartySocket } from '@/utils/party-socket'
import {
  canPartyChat,
  formatCountdown,
  formatPartyTime,
  isHallMember,
  memberStatusText,
  partyStatusText,
  SPECIES_LABEL
} from '@/utils/party'
import type { PartyBrief, PartySocketEvent } from '@/types/party'

const authStore = useAuthStore()
const partyStore = usePartyStore()
const id = ref(0)
const fallback = ref<PartyBrief | null>(null)
const connected = ref(false)
const acting = ref(false)
const inviteIds = ref('')
const showInvite = ref(false)
let socket: PartySocket | null = null

const party = computed(() => partyStore.current)
const isCreator = computed(
  () => !!party.value && party.value.creator_id === authStore.user?.id
)
const myStatus = computed(() => party.value?.my_status || null)
const isActive = computed(() => party.value?.status === 1)
const hallMember = computed(() => isHallMember(myStatus.value))
const canChat = computed(() => isActive.value && canPartyChat(myStatus.value))
const canUploadAlbum = computed(() => myStatus.value === 'CHECKED_IN')
const canOpenReview = computed(() => party.value?.status === 2 && hallMember.value)
const countdownText = computed(() => formatCountdown(party.value?.countdown_seconds))
const petFilterText = computed(() => {
  const filter = party.value?.pet_type_filter
  if (!filter) return '不限宠物'
  return SPECIES_LABEL[filter] || filter
})
const statusText = computed(() => {
  if (myStatus.value) return memberStatusText(myStatus.value)
  return partyStatusText(party.value?.status || fallback.value?.status)
})

const markers = computed(() => {
  if (!party.value) return []
  const result = [
    {
      id: 0,
      latitude: party.value.latitude,
      longitude: party.value.longitude,
      title: party.value.location_name,
      iconPath: '/static/logo.png',
      width: 32,
      height: 32
    }
  ]
  party.value.members.forEach((member, index) => {
    if (member.latitude == null || member.longitude == null) return
    result.push({
      id: index + 1,
      latitude: member.latitude,
      longitude: member.longitude,
      title: member.nickname || '宠友',
      iconPath: member.avatar || '/static/default-avatar.png',
      width: 28,
      height: 28
    })
  })
  return result
})

onLoad((query) => {
  id.value = Number(query?.id)
  fallback.value =
    [...partyStore.nearby, ...partyStore.mine, ...partyStore.invitations].find(
      (item) => item.id === id.value
    ) || null
})

onShow(async () => {
  if (!id.value) return
  try {
    await partyStore.fetchDetail(id.value)
    connectSocket()
  } catch {
    // 非成员从附近列表进入时，只展示摘要并允许先参加
  }
})

onHide(closeSocket)
onUnload(closeSocket)

function connectSocket() {
  if (!isActive.value || !hallMember.value || socket) return
  socket = new PartySocket(id.value, onSocketEvent, (value) => {
    connected.value = value
  })
  socket.connect()
}

function closeSocket() {
  socket?.close()
  socket = null
}

function onSocketEvent(event: PartySocketEvent) {
  partyStore.applySocketEvent(event, authStore.user?.id)
  if (event.event === 'error') {
    uni.showToast({ title: event.message, icon: 'none' })
  }
  if (event.event === 'party_status' && event.status === 2) {
    uni.showToast({ title: '聚会已结束，可查看回顾', icon: 'none' })
  }
  if (event.event === 'party_status' && event.status === 3) {
    uni.showToast({ title: '聚会已取消', icon: 'none' })
    closeSocket()
  }
}

async function refresh() {
  await partyStore.fetchDetail(id.value)
  if (isActive.value && hallMember.value) connectSocket()
}

async function runAction(action: () => Promise<unknown>, success: string) {
  if (acting.value) return
  acting.value = true
  try {
    await action()
    uni.showToast({ title: success, icon: 'success' })
    await refresh()
  } catch {
    // request handles message
  } finally {
    acting.value = false
  }
}

function onJoin() {
  runAction(() => joinParty(id.value), '已参加')
}

function onReject() {
  runAction(() => rejectParty(id.value), '已拒绝')
}

function onDepart() {
  runAction(() => departParty(id.value), '已出发')
}

async function onCheckin() {
  if (acting.value) return
  try {
    const location = await getCurrentLocation()
    acting.value = true
    const result = await checkinParty(id.value, { ...location, auto: false })
    socket?.sendStatus('CHECKED_IN', { ...location, auto: false })
    uni.showToast({
      title: `签到成功，距场地 ${Math.round(result.distance_m)} 米`,
      icon: 'none'
    })
    await refresh()
  } catch {
    // request / location handles message
  } finally {
    acting.value = false
  }
}

function onLeave() {
  uni.showModal({
    title: '确认离开聚会？',
    success: (res) => {
      if (res.confirm) runAction(() => leaveParty(id.value), '已离开')
    }
  })
}

function onCreatorAction(action: 'cancel' | 'end') {
  uni.showModal({
    title: action === 'cancel' ? '确认取消聚会？' : '确认结束聚会？',
    success: async (res) => {
      if (!res.confirm) return
      if (acting.value) return
      acting.value = true
      try {
        if (action === 'cancel') {
          await cancelParty(id.value)
          uni.showToast({ title: '聚会已取消', icon: 'success' })
          await refresh()
        } else {
          await endParty(id.value)
          uni.showToast({ title: '聚会已结束，正在生成回顾', icon: 'none' })
          await refresh()
          setTimeout(() => goModule('/pages/party/review'), 400)
        }
      } catch {
        // request handles message
      } finally {
        acting.value = false
      }
    }
  })
}

async function onInvite() {
  const ids = inviteIds.value
    .split(/[,，\s]+/)
    .map(Number)
    .filter((value) => Number.isInteger(value) && value > 0)
  if (!ids.length || ids.length > 50) {
    uni.showToast({ title: '请输入 1–50 个用户 ID', icon: 'none' })
    return
  }
  try {
    const result = await invitePartyUsers(id.value, [...new Set(ids)])
    showInvite.value = false
    inviteIds.value = ''
    uni.showToast({ title: `已邀请 ${result.invited_count} 人`, icon: 'none' })
  } catch {
    // request handles message
  }
}

async function reportRealtimeLocation() {
  try {
    const location = await partyStore.locateAndReport()
    socket?.sendLocation(location)
    await refresh()
    uni.showToast({ title: '位置已更新', icon: 'success' })
  } catch {
    // handled
  }
}

function goChat() {
  if (!canChat.value) {
    uni.showToast({ title: '参加后才能聊天', icon: 'none' })
    return
  }
  uni.navigateTo({ url: `/pages/party/chat?id=${id.value}` })
}

function goMembers() {
  uni.navigateTo({ url: `/pages/party/members?id=${id.value}` })
}

function goModule(path: string) {
  if (!hallMember.value) {
    uni.showToast({ title: '进入大厅后才能查看', icon: 'none' })
    return
  }
  uni.navigateTo({ url: `${path}?id=${id.value}` })
}
</script>

<template>
  <view class="page detail">
    <template v-if="party">
      <map
        class="map"
        :latitude="party.latitude"
        :longitude="party.longitude"
        :markers="markers"
        :show-location="true"
      />

      <view class="summary">
        <view class="summary__head">
          <text class="summary__title">{{ party.title }}</text>
          <text class="summary__status">{{ statusText }}</text>
        </view>
        <text class="summary__location">{{ party.location_name }}</text>
        <text v-if="party.description" class="summary__desc">{{ party.description }}</text>
        <text v-if="countdownText" class="summary__desc">{{ countdownText }}</text>
        <view class="summary__meta">
          <text>{{ party.member_count }}/{{ party.max_members }} 人</text>
          <text>{{ party.visibility === 'public' ? '公开聚会' : '仅限邀请' }}</text>
          <text>范围 {{ party.radius / 1000 }}km</text>
          <text>{{ petFilterText }}</text>
          <text v-if="party.start_time">{{ formatPartyTime(party.start_time) }}</text>
          <text>{{ connected ? '实时已连接' : '实时未连接' }}</text>
        </view>
      </view>

      <view v-if="hallMember" class="modules">
        <view class="module" @tap="goModule('/pages/party/pet-cards')">
          <text class="module__icon">🐾</text>
          <text>宠物名片</text>
        </view>
        <view class="module" @tap="goModule('/pages/party/album')">
          <text class="module__icon">📷</text>
          <text>{{ canUploadAlbum ? '聚会相册' : '相册(需签到上传)' }}</text>
        </view>
        <view v-if="isActive" class="module" @tap="goModule('/pages/party/voice')">
          <text class="module__icon">🎙️</text>
          <text>语音对讲</text>
        </view>
        <view v-if="canOpenReview || party.status === 2" class="module" @tap="goModule('/pages/party/review')">
          <text class="module__icon">📒</text>
          <text>聚会回顾</text>
        </view>
      </view>

      <view class="members">
        <view class="section-head">
          <text>成员动态</text>
          <view class="section-head__ops">
            <text class="link" @tap="goMembers">全部 ›</text>
            <text v-if="canChat" class="link" @tap="reportRealtimeLocation">更新位置</text>
          </view>
        </view>
        <view v-for="member in party.members.slice(0, 8)" :key="member.user_id" class="member">
          <image
            class="member__avatar"
            :src="member.avatar || '/static/default-avatar.png'"
            mode="aspectFill"
          />
          <view class="member__info">
            <text>{{ member.nickname || `用户${member.user_id}` }}</text>
            <text class="member__sub">
              {{ memberStatusText(member.status) }}
              <template v-if="member.eta_minutes != null"> · 约 {{ member.eta_minutes }} 分钟</template>
            </text>
          </view>
          <text v-if="member.is_creator" class="creator">发起人</text>
        </view>
      </view>

      <view v-if="showInvite" class="invite-box">
        <input v-model="inviteIds" placeholder="用户 ID，1–50 个，逗号分隔" />
        <view class="invite-box__btn" @tap="onInvite">发送邀请</view>
      </view>

      <view class="actions safe-bottom">
        <view v-if="isActive && myStatus === 'INVITED'" class="btn ghost" @tap="onReject">拒绝</view>
        <view v-if="isActive && (!myStatus || myStatus === 'INVITED')" class="btn primary" @tap="onJoin">参加</view>
        <view v-if="isActive && myStatus === 'JOINED'" class="btn primary" @tap="onDepart">出发了</view>
        <view
          v-if="isActive && (myStatus === 'JOINED' || myStatus === 'EN_ROUTE')"
          class="btn primary"
          @tap="onCheckin"
        >
          签到(50米内)
        </view>
        <view v-if="canChat" class="btn ghost" @tap="goChat">聊天</view>
        <view v-if="canOpenReview" class="btn ghost" @tap="goModule('/pages/party/review')">回顾</view>
        <view v-if="canChat && !isCreator" class="btn danger" @tap="onLeave">离开</view>
        <view v-if="isCreator && isActive" class="btn ghost" @tap="showInvite = !showInvite">邀请</view>
        <view v-if="isCreator && isActive" class="btn danger" @tap="onCreatorAction('cancel')">取消</view>
        <view v-if="isCreator && isActive" class="btn primary" @tap="onCreatorAction('end')">结束</view>
      </view>
    </template>

    <view v-else-if="fallback" class="fallback">
      <text class="fallback__title">{{ fallback.title }}</text>
      <text>{{ fallback.location_name }}</text>
      <text class="fallback__tip">参加后可查看成员和实时大厅</text>
      <view class="btn primary" @tap="onJoin">参加聚会</view>
    </view>
    <view v-else class="loading">加载中...</view>
  </view>
</template>

<style lang="scss" scoped>
.detail {
  padding-bottom: calc(140rpx + #{$safe-bottom});
}

.map {
  width: 100%;
  height: 430rpx;
}

.summary,
.members,
.invite-box,
.modules {
  margin: 20rpx 28rpx 0;
  padding: 26rpx;
  background: $white;
  border-radius: $card-radius;
}

.summary {
  &__head,
  &__meta {
    display: flex;
    align-items: center;
  }

  &__head {
    justify-content: space-between;
    gap: 16rpx;
  }

  &__title {
    font-size: 34rpx;
    font-weight: 700;
  }

  &__status {
    color: $primary;
    font-size: 23rpx;
  }

  &__location,
  &__desc {
    display: block;
    margin-top: 15rpx;
  }

  &__location {
    color: $text-secondary;
    font-size: 26rpx;
  }

  &__desc {
    line-height: 1.6;
    font-size: 26rpx;
  }

  &__meta {
    flex-wrap: wrap;
    gap: 20rpx;
    margin-top: 18rpx;
    color: $text-placeholder;
    font-size: 22rpx;
  }
}

.modules {
  display: flex;
  gap: 12rpx;
}

.module {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  font-size: 22rpx;
  color: $text-secondary;

  &__icon {
    font-size: 36rpx;
  }
}

.section-head {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12rpx;
  font-size: 29rpx;
  font-weight: 600;

  &__ops {
    display: flex;
    gap: 20rpx;
  }
}

.link {
  color: $primary;
  font-size: 24rpx;
  font-weight: 400;
}

.member {
  display: flex;
  align-items: center;
  padding: 18rpx 0;
  border-top: 1rpx solid $border-color;

  &__avatar {
    width: 70rpx;
    height: 70rpx;
    border-radius: 50%;
    background: #eee;
  }

  &__info {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 6rpx;
    margin-left: 16rpx;
    font-size: 26rpx;
  }

  &__sub {
    color: $text-placeholder;
    font-size: 21rpx;
  }
}

.creator {
  color: $primary;
  font-size: 21rpx;
}

.invite-box {
  display: flex;
  gap: 12rpx;

  input {
    flex: 1;
    font-size: 25rpx;
  }

  &__btn {
    padding: 12rpx 18rpx;
    color: #fff;
    background: $primary;
    border-radius: 24rpx;
    font-size: 23rpx;
  }
}

.actions {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  gap: 12rpx;
  padding: 16rpx 24rpx;
  overflow-x: auto;
  background: $white;
  border-top: 1rpx solid $border-color;
  z-index: 20;
}

.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 120rpx;
  height: 68rpx;
  padding: 0 22rpx;
  border-radius: 34rpx;
  font-size: 25rpx;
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
}

.fallback,
.loading {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  margin: 40rpx 28rpx;
  padding: 36rpx;
  background: $white;
  border-radius: $card-radius;
}

.fallback {
  &__title {
    font-size: 34rpx;
    font-weight: 700;
  }

  &__tip {
    color: $text-placeholder;
    font-size: 24rpx;
  }
}

.loading {
  text-align: center;
  color: $text-placeholder;
}
</style>
