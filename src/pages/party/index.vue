<script setup lang="ts">
import { computed, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import { usePartyStore } from '@/stores/party'
import { requireLogin } from '@/utils/permission'
import PartyCard from '@/components/PartyCard.vue'
import Empty from '@/components/Empty.vue'
import type { PartyBrief } from '@/types/party'

type Tab = 'nearby' | 'mine' | 'invitations'

const partyStore = usePartyStore()
const active = ref<Tab>('nearby')
const radius = ref(3000)
const radiusOptions = [500, 1000, 3000, 5000, 10000, 20000]

function radiusLabel(value: number) {
  return value >= 1000 ? `${value / 1000}KM` : `${value}m`
}

const tabs = computed(() => [
  { key: 'nearby' as const, label: '附近' },
  { key: 'mine' as const, label: '我的' },
  {
    key: 'invitations' as const,
    label: `邀请${partyStore.invitationCount ? ` ${partyStore.invitationCount}` : ''}`
  }
])

const list = computed(() => {
  if (active.value === 'mine') return partyStore.mine
  if (active.value === 'invitations') return partyStore.invitations
  return partyStore.nearby
})

onShow(async () => {
  if (!requireLogin('/pages/party/index')) return
  await load()
})

onPullDownRefresh(async () => {
  await load()
  uni.stopPullDownRefresh()
})

async function load() {
  try {
    await partyStore.fetchLobby(radius.value)
  } catch {
    // request / location layer handles message
  }
}

function onRadiusChange(event: { detail: { value: string } }) {
  radius.value = radiusOptions[Number(event.detail.value)] || 3000
  load()
}

function goDetail(party: PartyBrief) {
  uni.navigateTo({ url: `/pages/party/detail?id=${party.id}` })
}

function goCreate() {
  uni.navigateTo({ url: '/pages/party/create' })
}

function goVenues() {
  uni.navigateTo({ url: '/pages/venue/index' })
}
</script>

<template>
  <view class="page lobby">
    <view class="hero">
      <view>
        <text class="hero__title">宠友聚会</text>
        <text class="hero__desc">发现附近宠友，一起出发</text>
      </view>
      <view class="hero__create" @tap="goCreate">发起聚会</view>
    </view>

    <view class="venue-entry" @tap="goVenues">
      <view>
        <text class="venue-entry__title">智能场地推荐</text>
        <text class="venue-entry__desc">按距离、友好度和口碑匹配附近公园/咖啡馆</text>
      </view>
      <text>›</text>
    </view>

    <view class="toolbar">
      <view class="tabs">
        <view
          v-for="tab in tabs"
          :key="tab.key"
          class="tabs__item"
          :class="{ active: active === tab.key }"
          @tap="active = tab.key"
        >
          {{ tab.label }}
        </view>
      </view>
      <picker
        v-if="active === 'nearby'"
        :range="radiusOptions"
        :value="radiusOptions.indexOf(radius)"
        @change="onRadiusChange"
      >
        <view class="radius">{{ radiusLabel(radius) }} ▾</view>
      </picker>
    </view>

    <view class="content">
      <PartyCard v-for="party in list" :key="party.id" :party="party" @click="goDetail" />
      <Empty
        v-if="!list.length && !partyStore.loading"
        :text="active === 'invitations' ? '暂无待回复邀请' : '暂无聚会'"
      />
      <view v-if="partyStore.loading" class="loading">加载中...</view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 38rpx 32rpx;
  color: #fff;
  background: linear-gradient(135deg, #43a047, #66bb6a);

  &__title {
    display: block;
    font-size: 38rpx;
    font-weight: 700;
  }

  &__desc {
    display: block;
    margin-top: 8rpx;
    font-size: 23rpx;
    opacity: 0.9;
  }

  &__create {
    padding: 14rpx 22rpx;
    border: 1rpx solid rgba(255, 255, 255, 0.7);
    border-radius: 32rpx;
    font-size: 24rpx;
  }
}

.venue-entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 20rpx 32rpx 0;
  padding: 22rpx 24rpx;
  background: $white;
  border-radius: $card-radius;

  &__title {
    display: block;
    font-size: 28rpx;
    font-weight: 600;
  }

  &__desc {
    display: block;
    margin-top: 6rpx;
    font-size: 22rpx;
    color: $text-placeholder;
  }
}

.toolbar {
  display: flex;
  align-items: center;
  padding: 0 28rpx;
  background: $white;
  border-bottom: 1rpx solid $border-color;
}

.tabs {
  display: flex;
  flex: 1;

  &__item {
    position: relative;
    padding: 25rpx 22rpx;
    font-size: 27rpx;
    color: $text-secondary;

    &.active {
      color: $primary;
      font-weight: 600;
    }

    &.active::after {
      content: '';
      position: absolute;
      right: 22rpx;
      bottom: 0;
      left: 22rpx;
      height: 5rpx;
      border-radius: 3rpx;
      background: $primary;
    }
  }
}

.radius {
  padding: 8rpx 12rpx;
  font-size: 23rpx;
  color: $text-secondary;
}

.content {
  padding: 24rpx 30rpx 50rpx;
}

.loading {
  padding: 30rpx;
  text-align: center;
  color: $text-placeholder;
  font-size: 24rpx;
}
</style>
