<script setup lang="ts">
import { ref } from 'vue'
import { onLoad, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { getHospitals } from '@/api/common'
import Empty from '@/components/Empty.vue'
import type { Hospital } from '@/types'

const list = ref<Hospital[]>([])
const keyword = ref('')
const page = ref(1)
const finished = ref(false)
const loading = ref(false)

onLoad(() => {
  load(true)
})

onPullDownRefresh(async () => {
  await load(true)
  uni.stopPullDownRefresh()
})

onReachBottom(() => {
  if (!finished.value) load()
})

async function load(reset = false) {
  if (loading.value) return
  if (reset) {
    page.value = 1
    finished.value = false
  }
  loading.value = true
  try {
    const res = await getHospitals({
      page: page.value,
      size: 10,
      keyword: keyword.value || undefined
    })
    const items = res?.items || []
    list.value = reset ? items : [...list.value, ...items]
    if (items.length < 10) finished.value = true
    else page.value += 1
  } catch {
    if (reset) list.value = []
  } finally {
    loading.value = false
  }
}

function onSearch() {
  load(true)
}

function callPhone(phone: string) {
  uni.makePhoneCall({ phoneNumber: phone })
}
</script>

<template>
  <view class="page">
    <view class="search-bar">
      <u-search
        v-model="keyword"
        placeholder="搜索医院名称"
        :show-action="true"
        action-text="搜索"
        @search="onSearch"
        @custom="onSearch"
      />
    </view>

    <view class="list">
      <view v-for="h in list" :key="h.id" class="item">
        <text class="item__name">{{ h.name }}</text>
        <text class="item__addr">{{ h.address || '' }}{{ h.city ? ` · ${h.city}` : '' }}</text>
        <view class="item__footer">
          <text v-if="h.phone" class="item__phone" @tap="callPhone(h.phone!)">
            {{ h.phone }}
          </text>
        </view>
      </view>
      <Empty v-if="!list.length && !loading" text="暂无医院数据" />
      <view v-if="finished && list.length" class="footer-tip">没有更多了</view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.search-bar {
  padding: 16rpx 24rpx;
  background: $white;
}

.list {
  padding: 24rpx 32rpx;
}

.item {
  background: $white;
  border-radius: $card-radius;
  padding: 24rpx;
  margin-bottom: 16rpx;

  &__name {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
  }

  &__addr {
    display: block;
    margin-top: 8rpx;
    font-size: 24rpx;
    color: $text-secondary;
  }

  &__footer {
    display: flex;
    justify-content: space-between;
    margin-top: 16rpx;
    font-size: 24rpx;
  }

  &__phone {
    color: $primary;
  }
}

.footer-tip {
  text-align: center;
  color: $text-placeholder;
  font-size: 22rpx;
  padding: 24rpx;
}
</style>
