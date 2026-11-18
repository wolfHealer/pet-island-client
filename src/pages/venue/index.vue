<script setup lang="ts">
import { computed, ref } from 'vue'
import { onPullDownRefresh, onReachBottom, onShow } from '@dcloudio/uni-app'
import { getRecommendedVenues } from '@/api/venue'
import { usePartyStore } from '@/stores/party'
import { requireLogin } from '@/utils/permission'
import { VENUE_CATEGORY_OPTIONS } from '@/utils/party'
import VenueCard from '@/components/VenueCard.vue'
import Empty from '@/components/Empty.vue'
import type { VenueCategory, VenueListItem, VenueSort } from '@/types/venue'

const partyStore = usePartyStore()
const list = ref<VenueListItem[]>([])
const total = ref(0)
const page = ref(1)
const loading = ref(false)
const finished = ref(false)
const category = ref<VenueCategory | ''>('')
const sort = ref<VenueSort>('recommend')
const radius = ref(5000)

const sorts: { label: string; value: VenueSort }[] = [
  { label: '推荐', value: 'recommend' },
  { label: '距离', value: 'distance' },
  { label: '评分', value: 'rating' }
]
const radii = [2000, 5000, 10000]
const categoryLabel = computed(
  () => VENUE_CATEGORY_OPTIONS.find((item) => item.value === category.value)?.label || '全部类型'
)

onShow(() => {
  if (!requireLogin('/pages/venue/index')) return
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
    const location = partyStore.location || (await partyStore.locateAndReport())
    const res = await getRecommendedVenues({
      latitude: location.latitude,
      longitude: location.longitude,
      pet_type: undefined,
      category: category.value || undefined,
      radius: radius.value,
      sort: sort.value,
      page: page.value,
      page_size: 10
    })
    total.value = res.total || 0
    const items = res.list || []
    list.value = reset ? items : [...list.value, ...items]
    if (items.length < 10) finished.value = true
    else page.value += 1
  } catch {
    if (reset) list.value = []
  } finally {
    loading.value = false
  }
}

function onCategory(e: { detail: { value: string } }) {
  const idx = Number(e.detail.value)
  category.value = idx === 0 ? '' : VENUE_CATEGORY_OPTIONS[idx - 1]?.value || ''
  load(true)
}

function onSort(value: VenueSort) {
  sort.value = value
  load(true)
}

function onRadius(e: { detail: { value: string } }) {
  radius.value = radii[Number(e.detail.value)] || 5000
  load(true)
}

function goDetail(venue: VenueListItem) {
  uni.navigateTo({ url: `/pages/venue/detail?id=${venue.venue_id}` })
}

function goReport() {
  uni.navigateTo({ url: '/pages/venue/report' })
}
</script>

<template>
  <view class="page venues">
    <view class="toolbar">
      <picker :range="['全部类型', ...VENUE_CATEGORY_OPTIONS.map((item) => item.label)]" @change="onCategory">
        <text>{{ categoryLabel }} ▾</text>
      </picker>
      <picker :range="radii" :value="radii.indexOf(radius)" @change="onRadius">
        <text>{{ radius / 1000 }}km ▾</text>
      </picker>
      <text class="link" @tap="goReport">上报场地</text>
    </view>
    <view class="sorts">
      <text
        v-for="item in sorts"
        :key="item.value"
        :class="{ active: sort === item.value }"
        @tap="onSort(item.value)"
      >
        {{ item.label }}
      </text>
    </view>
    <VenueCard v-for="venue in list" :key="venue.venue_id" :venue="venue" @click="goDetail" />
    <Empty v-if="!list.length && !loading" text="附近暂无匹配场地" />
    <view v-if="loading" class="hint">加载中...</view>
  </view>
</template>

<style lang="scss" scoped>
.venues {
  padding: 20rpx 28rpx 48rpx;
}

.toolbar,
.sorts {
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-bottom: 16rpx;
  font-size: 24rpx;
  color: $text-secondary;
}

.toolbar {
  justify-content: space-between;
}

.link {
  color: $primary;
}

.sorts text {
  padding: 6rpx 16rpx;
  border-radius: 20rpx;

  &.active {
    color: #fff;
    background: $primary;
  }
}

.hint {
  text-align: center;
  color: $text-placeholder;
  padding: 24rpx;
}
</style>
