<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getPartyMembers } from '@/api/party'
import { useAuthStore } from '@/stores/auth'
import { usePartyStore } from '@/stores/party'
import { memberStatusText, parsePartyId } from '@/utils/party'
import type { PartyMember, PartyMemberStatus } from '@/types/party'

const FILTERS: { label: string; value: PartyMemberStatus | 'ALL' }[] = [
  { label: '全部', value: 'ALL' },
  { label: '已参加', value: 'JOINED' },
  { label: '已出发', value: 'EN_ROUTE' },
  { label: '已签到', value: 'CHECKED_IN' },
  { label: '已邀请', value: 'INVITED' }
]

const authStore = useAuthStore()
const partyStore = usePartyStore()
const partyId = ref(0)
const members = ref<PartyMember[]>([])
const loading = ref(false)
const filter = ref<PartyMemberStatus | 'ALL'>('ALL')

const list = computed(() =>
  filter.value === 'ALL' ? members.value : members.value.filter((item) => item.status === filter.value)
)
const myUserId = computed(() => authStore.user?.id)

onLoad(async (query) => {
  partyId.value = parsePartyId(query)
  if (!partyId.value) return
  if (!partyStore.current || partyStore.current.id !== partyId.value) {
    await partyStore.fetchDetail(partyId.value).catch(() => {})
  }
  await load()
})

async function load() {
  loading.value = true
  try {
    const res = await getPartyMembers(partyId.value)
    members.value = res.items || []
  } catch {
    members.value = partyStore.current?.members || []
  } finally {
    loading.value = false
  }
}

function formatTime(value?: string | null) {
  if (!value) return ''
  return value.replace('T', ' ').slice(0, 16)
}
</script>

<template>
  <view class="page members">
    <view class="tip">计入人数的是已参加 / 已出发 / 已签到。他人坐标已做模糊处理，本人保持原值。</view>
    <view class="filters">
      <text
        v-for="item in FILTERS"
        :key="item.value"
        :class="{ active: filter === item.value }"
        @tap="filter = item.value"
      >
        {{ item.label }}
      </text>
    </view>

    <view v-if="loading && !list.length" class="empty">加载中...</view>
    <view v-for="member in list" :key="member.user_id" class="card">
      <image class="card__avatar" :src="member.avatar || '/static/default-avatar.png'" mode="aspectFill" />
      <view class="card__body">
        <view class="card__name">
          <text>{{ member.nickname || `用户${member.user_id}` }}</text>
          <text v-if="member.is_creator" class="badge">发起人</text>
          <text v-if="member.user_id === myUserId" class="badge ghost">我</text>
        </view>
        <text class="card__meta">{{ memberStatusText(member.status) }}</text>
        <text v-if="member.eta_minutes != null" class="card__meta">预计 {{ member.eta_minutes }} 分钟到达</text>
        <text v-if="member.checkin_time" class="card__meta">签到 {{ formatTime(member.checkin_time) }}</text>
      </view>
    </view>
    <view v-if="!loading && !list.length" class="empty">暂无成员</view>
  </view>
</template>

<style lang="scss" scoped>
.members {
  padding: 20rpx 28rpx 48rpx;
}

.tip {
  margin-bottom: 16rpx;
  color: $text-placeholder;
  font-size: 22rpx;
  line-height: 1.5;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 16rpx;

  text {
    padding: 8rpx 18rpx;
    background: $white;
    border-radius: 20rpx;
    font-size: 22rpx;
    color: $text-secondary;

    &.active {
      color: #fff;
      background: $primary;
    }
  }
}

.card {
  display: flex;
  gap: 16rpx;
  padding: 22rpx;
  margin-bottom: 16rpx;
  background: $white;
  border-radius: $card-radius;

  &__avatar {
    width: 88rpx;
    height: 88rpx;
    border-radius: 50%;
    background: #eee;
    flex-shrink: 0;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__name {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8rpx;
    font-size: 28rpx;
    font-weight: 600;
  }

  &__meta {
    display: block;
    margin-top: 6rpx;
    color: $text-secondary;
    font-size: 22rpx;
  }
}

.badge {
  padding: 2rpx 10rpx;
  color: $primary;
  background: rgba(76, 175, 80, 0.12);
  border-radius: 12rpx;
  font-size: 20rpx;
  font-weight: 400;

  &.ghost {
    color: $text-secondary;
    background: $bg-color;
  }
}

.empty {
  padding: 80rpx 0;
  text-align: center;
  color: $text-placeholder;
}
</style>
