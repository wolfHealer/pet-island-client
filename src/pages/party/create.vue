<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { createParty, getPartyParks } from '@/api/party'
import { getRecommendedVenues } from '@/api/venue'
import { usePartyStore } from '@/stores/party'
import { requireLogin } from '@/utils/permission'
import type { PartyPark, PartyPetFilter, PartyVisibility } from '@/types/party'
import type { VenueListItem } from '@/types/venue'

const partyStore = usePartyStore()
const parks = ref<PartyPark[]>([])
const venues = ref<VenueListItem[]>([])
const submitting = ref(false)
const radii = [1000, 3000, 5000, 10000] as const
const filters = [
  { label: '不限宠物', value: null },
  { label: '狗狗', value: 'dog' },
  { label: '猫咪', value: 'cat' },
  { label: '其他', value: 'other' }
] as const
const visibilities = [
  { label: '公开并邀请附近用户', value: 'public' },
  { label: '仅手动邀请', value: 'invite_only' }
] as const

const form = ref({
  title: '',
  description: '',
  location_name: '',
  latitude: 0,
  longitude: 0,
  radius: 3000 as (typeof radii)[number],
  max_members: 50,
  pet_type_filter: null as PartyPetFilter | null,
  visibility: 'public' as PartyVisibility,
  start_date: '',
  start_time: ''
})

const filterLabel = computed(
  () => filters.find((item) => item.value === form.value.pet_type_filter)?.label || '不限宠物'
)
const visibilityLabel = computed(
  () =>
    visibilities.find((item) => item.value === form.value.visibility)?.label ||
    '公开并邀请附近用户'
)

onLoad(async (query) => {
  if (!requireLogin('/pages/party/create')) return
  try {
    const location = partyStore.location || (await partyStore.locateAndReport())
    form.value.latitude = location.latitude
    form.value.longitude = location.longitude
    const [parkList, venueRes] = await Promise.all([
      getPartyParks(location).catch(() => [] as PartyPark[]),
      getRecommendedVenues({
        latitude: location.latitude,
        longitude: location.longitude,
        radius: 5000,
        sort: 'recommend',
        page: 1,
        page_size: 8
      }).catch(() => ({ list: [] as VenueListItem[], total: 0 }))
    ])
    parks.value = parkList
    venues.value = venueRes.list || []
    if (query?.name && query?.lat && query?.lng) {
      form.value.location_name = decodeURIComponent(query.name)
      form.value.latitude = Number(query.lat)
      form.value.longitude = Number(query.lng)
    } else if (venues.value[0]) {
      chooseVenue(venues.value[0])
    } else if (parks.value[0]) {
      choosePark(parks.value[0])
    }
  } catch {
    // location helper handles message
  }
})

function choosePark(park: PartyPark) {
  form.value.location_name = park.name
  form.value.latitude = park.latitude
  form.value.longitude = park.longitude
}

function chooseVenue(venue: VenueListItem) {
  form.value.location_name = venue.name
  form.value.latitude = venue.latitude
  form.value.longitude = venue.longitude
}

function goVenues() {
  uni.navigateTo({ url: '/pages/venue/index' })
}

function onRadiusChange(event: { detail: { value: string } }) {
  form.value.radius = radii[Number(event.detail.value)] || 3000
}

function onFilterChange(event: { detail: { value: string } }) {
  form.value.pet_type_filter = filters[Number(event.detail.value)]?.value || null
}

function onVisibilityChange(event: { detail: { value: string } }) {
  form.value.visibility = visibilities[Number(event.detail.value)]?.value || 'public'
}

function onStartDateChange(event: { detail: { value: string } }) {
  form.value.start_date = event.detail.value
}

function onStartTimeChange(event: { detail: { value: string } }) {
  form.value.start_time = event.detail.value
}

async function onSubmit() {
  if (!form.value.title.trim()) {
    uni.showToast({ title: '请输入聚会标题', icon: 'none' })
    return
  }
  if (!form.value.location_name.trim() || !form.value.latitude || !form.value.longitude) {
    uni.showToast({ title: '请选择聚会地点', icon: 'none' })
    return
  }
  if (form.value.max_members < 2 || form.value.max_members > 200) {
    uni.showToast({ title: '人数上限需为 2–200', icon: 'none' })
    return
  }
  if (submitting.value) return
  submitting.value = true
  try {
    const startTime =
      form.value.start_date && form.value.start_time
        ? `${form.value.start_date}T${form.value.start_time}:00`
        : undefined
    const result = await createParty({
      title: form.value.title.trim(),
      description: form.value.description.trim() || undefined,
      location_name: form.value.location_name.trim(),
      latitude: form.value.latitude,
      longitude: form.value.longitude,
      radius: form.value.radius,
      max_members: form.value.max_members,
      pet_type_filter: form.value.pet_type_filter || undefined,
      visibility: form.value.visibility,
      start_time: startTime
    })
    uni.showToast({
      title: result.invited_count ? `已邀请 ${result.invited_count} 位附近宠友` : '发起成功',
      icon: 'none'
    })
    setTimeout(() => {
      uni.redirectTo({ url: `/pages/party/detail?id=${result.id}` })
    }, 600)
  } catch {
    // request handles message
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <view class="page create">
    <view class="form-card">
      <view class="field">
        <text class="field__label">主题</text>
        <input v-model="form.title" maxlength="100" placeholder="周末柯基公园聚会" />
      </view>
      <view class="field textarea">
        <text class="field__label">说明</text>
        <textarea
          v-model="form.description"
          maxlength="500"
          placeholder="简单介绍聚会安排（选填）"
          auto-height
        />
      </view>
    </view>

    <view class="section">
      <view class="section__head">
        <text class="section__title">智能推荐场地</text>
        <text class="section__more" @tap="goVenues">更多 ›</text>
      </view>
      <scroll-view scroll-x class="parks">
        <view class="parks__row">
          <view
            v-for="venue in venues"
            :key="venue.venue_id"
            class="park"
            :class="{ active: form.location_name === venue.name }"
            @tap="chooseVenue(venue)"
          >
            <text class="park__name">{{ venue.name }}</text>
            <text class="park__distance">{{ venue.distance_display || `${venue.distance}m` }} · {{ venue.category_display }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <view class="section">
      <text class="section__title">推荐宠物公园</text>
      <scroll-view scroll-x class="parks">
        <view class="parks__row">
          <view
            v-for="park in parks"
            :key="park.name"
            class="park"
            :class="{ active: form.location_name === park.name }"
            @tap="choosePark(park)"
          >
            <text class="park__name">{{ park.name }}</text>
            <text class="park__distance">
              {{ park.city || '附近' }} · {{ Math.round(park.distance_m) }}m
            </text>
          </view>
        </view>
      </scroll-view>
      <view class="location">
        <u-icon name="map" color="#4CAF50" size="17" />
        <input v-model="form.location_name" maxlength="200" placeholder="地点名称" />
      </view>
    </view>

    <view class="form-card">
      <picker :range="radii" :value="radii.indexOf(form.radius)" @change="onRadiusChange">
        <view class="field">
          <text class="field__label">邀请范围</text>
          <text>{{ form.radius / 1000 }}KM ›</text>
        </view>
      </picker>
      <view class="field">
        <text class="field__label">人数上限</text>
        <input v-model.number="form.max_members" type="number" class="right" />
      </view>
      <picker :range="filters" range-key="label" @change="onFilterChange">
        <view class="field">
          <text class="field__label">宠物类型</text>
          <text>{{ filterLabel }} ›</text>
        </view>
      </picker>
      <picker :range="visibilities" range-key="label" @change="onVisibilityChange">
        <view class="field">
          <text class="field__label">可见范围</text>
          <text>{{ visibilityLabel }} ›</text>
        </view>
      </picker>
      <picker mode="date" :value="form.start_date" @change="onStartDateChange">
        <view class="field">
          <text class="field__label">开始日期</text>
          <text>{{ form.start_date || '现在开始' }} ›</text>
        </view>
      </picker>
      <picker v-if="form.start_date" mode="time" :value="form.start_time" @change="onStartTimeChange">
        <view class="field">
          <text class="field__label">开始时间</text>
          <text>{{ form.start_time || '请选择' }} ›</text>
        </view>
      </picker>
    </view>

    <view class="submit" :class="{ disabled: submitting }" @tap="onSubmit">
      {{ submitting ? '发起中...' : '立即发起' }}
    </view>
  </view>
</template>

<style lang="scss" scoped>
.create {
  padding: 24rpx 30rpx 60rpx;
}

.form-card {
  margin-bottom: 22rpx;
  padding: 0 26rpx;
  background: $white;
  border-radius: $card-radius;
}

.field {
  display: flex;
  align-items: center;
  gap: 20rpx;
  min-height: 88rpx;
  border-bottom: 1rpx solid $border-color;
  font-size: 27rpx;

  &:last-child {
    border-bottom: 0;
  }

  &__label {
    width: 150rpx;
    flex-shrink: 0;
    color: $text-secondary;
  }

  input,
  textarea {
    flex: 1;
    font-size: 27rpx;
  }

  > text:last-child {
    flex: 1;
    text-align: right;
  }

  &.textarea {
    align-items: flex-start;
    padding: 25rpx 0;
  }
}

.right {
  text-align: right;
}

.section {
  margin-bottom: 22rpx;
  padding: 24rpx 26rpx;
  background: $white;
  border-radius: $card-radius;

  &__title {
    display: block;
    margin-bottom: 18rpx;
    font-size: 28rpx;
    font-weight: 600;
  }

  &__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 18rpx;

    .section__title {
      margin-bottom: 0;
    }
  }

  &__more {
    color: $primary;
    font-size: 24rpx;
    font-weight: 400;
  }
}

.parks {
  width: 100%;

  &__row {
    display: flex;
    gap: 14rpx;
  }
}

.park {
  width: 250rpx;
  flex-shrink: 0;
  padding: 18rpx;
  border: 2rpx solid $border-color;
  border-radius: 14rpx;

  &.active {
    border-color: $primary;
    background: rgba(76, 175, 80, 0.06);
  }

  &__name,
  &__distance {
    display: block;
  }

  &__name {
    font-size: 25rpx;
  }

  &__distance {
    margin-top: 8rpx;
    font-size: 21rpx;
    color: $text-placeholder;
  }
}

.location {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-top: 20rpx;
  padding: 18rpx;
  background: $bg-color;
  border-radius: 12rpx;

  input {
    flex: 1;
    font-size: 25rpx;
  }
}

.submit {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 88rpx;
  margin-top: 36rpx;
  color: #fff;
  background: $primary;
  border-radius: 44rpx;
  font-size: 30rpx;
  font-weight: 600;

  &.disabled {
    opacity: 0.6;
  }
}
</style>
