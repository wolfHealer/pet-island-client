<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { addVenueReview, getVenueDetail } from '@/api/venue'
import { uploadFile } from '@/api/request'
import { chooseAndCompressImage } from '@/utils/platform'
import type { VenueDetail } from '@/types/venue'

const REVIEW_TAGS = ['设施齐全', '干净卫生', '适合大型犬', '适合猫咪', '好停车', '人少清静']

const id = ref(0)
const venue = ref<VenueDetail | null>(null)
const rating = ref(5)
const content = ref('')
const photos = ref<string[]>([])
const tags = ref<string[]>([])
const submitting = ref(false)

const markers = computed(() => {
  if (!venue.value) return []
  return [
    {
      id: 1,
      latitude: venue.value.latitude,
      longitude: venue.value.longitude,
      title: venue.value.name,
      width: 32,
      height: 32
    }
  ]
})

onLoad(async (query) => {
  id.value = Number(query?.id)
  if (!id.value) return
  await load()
})

async function load() {
  venue.value = await getVenueDetail(id.value)
}

function toggleTag(tag: string) {
  const idx = tags.value.indexOf(tag)
  if (idx >= 0) tags.value.splice(idx, 1)
  else tags.value.push(tag)
}

async function addPhoto() {
  try {
    const paths = await chooseAndCompressImage(3)
    uni.showLoading({ title: '上传中...', mask: true })
    for (const path of paths) {
      const result = await uploadFile(path, { type: 'party_image' })
      photos.value.push(result.url)
    }
  } catch {
    // ignore
  } finally {
    uni.hideLoading()
  }
}

async function onSubmit() {
  if (submitting.value) return
  submitting.value = true
  try {
    await addVenueReview(id.value, {
      rating: rating.value,
      content: content.value.trim() || undefined,
      photos: photos.value,
      tags: tags.value
    })
    content.value = ''
    photos.value = []
    tags.value = []
    uni.showToast({ title: '评价已提交', icon: 'success' })
    await load()
  } catch {
    // handled
  } finally {
    submitting.value = false
  }
}

function openMap() {
  if (!venue.value) return
  uni.openLocation({
    latitude: venue.value.latitude,
    longitude: venue.value.longitude,
    name: venue.value.name,
    address: venue.value.address || ''
  })
}

function goParty(partyId: number) {
  uni.navigateTo({ url: `/pages/party/detail?id=${partyId}` })
}

function useVenue() {
  if (!venue.value) return
  uni.navigateTo({
    url: `/pages/party/create?venue_id=${venue.value.venue_id}&name=${encodeURIComponent(venue.value.name)}&lat=${venue.value.latitude}&lng=${venue.value.longitude}`
  })
}
</script>

<template>
  <view class="page detail" v-if="venue">
    <swiper v-if="venue.images?.length" class="swiper" indicator-dots>
      <swiper-item v-for="url in venue.images" :key="url">
        <image :src="url" mode="aspectFill" />
      </swiper-item>
    </swiper>
    <map
      class="map"
      :latitude="venue.latitude"
      :longitude="venue.longitude"
      :markers="markers"
      @tap="openMap"
    />

    <view class="card">
      <view class="head">
        <text class="name">{{ venue.name }}</text>
        <text class="open">{{ venue.open_status === 'open' ? '营业中' : venue.open_hours_display || '时间未知' }}</text>
      </view>
      <text class="addr">{{ venue.category_display }} · {{ venue.address }}</text>
      <text>评分 {{ venue.avg_rating }} · 友好度 {{ venue.pet_friendly_level }}/5 · 容量 {{ venue.max_capacity || '-' }}</text>
      <view class="tags">
        <text v-for="item in venue.features" :key="item">{{ item }}</text>
      </view>
      <view class="btn primary" @tap="useVenue">用这个场地发起聚会</view>
    </view>

    <view class="card" v-if="venue.tips?.length">
      <text class="title">贴士</text>
      <text v-for="tip in venue.tips" :key="tip">· {{ tip }}</text>
    </view>

    <view class="card" v-if="venue.nearby_parties?.length">
      <text class="title">附近进行中的聚会</text>
      <view v-for="party in venue.nearby_parties" :key="party.party_id" class="party" @tap="goParty(party.party_id)">
        <text>{{ party.title }}</text>
        <text class="sub">{{ party.member_count || 0 }} 人</text>
      </view>
    </view>

    <view class="card">
      <text class="title">评价</text>
      <view v-for="item in venue.reviews" :key="item.user_id + (item.created_at || '')" class="review">
        <text class="review__name">{{ item.nickname || '宠友' }} · {{ item.rating }} 分</text>
        <text>{{ item.content }}</text>
      </view>
      <view v-if="!venue.reviews?.length" class="sub">暂无评价</view>
    </view>

    <view class="card">
      <text class="title">我要评价</text>
      <view class="stars">
        <text v-for="n in 5" :key="n" :class="{ on: n <= rating }" @tap="rating = n">★</text>
      </view>
      <textarea v-model="content" maxlength="500" placeholder="分享一下带毛孩子来的体验" auto-height />
      <view class="tags">
        <text v-for="tag in REVIEW_TAGS" :key="tag" :class="{ on: tags.includes(tag) }" @tap="toggleTag(tag)">{{ tag }}</text>
      </view>
      <view class="photos">
        <image v-for="url in photos" :key="url" :src="url" mode="aspectFill" />
        <view class="add" @tap="addPhoto">+</view>
      </view>
      <view class="btn primary" @tap="onSubmit">{{ submitting ? '提交中...' : '提交评价' }}</view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.swiper,
.map {
  width: 100%;
  height: 320rpx;
}

.swiper image {
  width: 100%;
  height: 100%;
}

.card {
  margin: 20rpx 28rpx 0;
  padding: 24rpx;
  background: $white;
  border-radius: $card-radius;
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  font-size: 26rpx;
  color: $text-secondary;
}

.head {
  display: flex;
  justify-content: space-between;
  gap: 12rpx;
}

.name,
.title {
  color: $text-primary;
  font-size: 32rpx;
  font-weight: 700;
}

.title {
  font-size: 28rpx;
}

.open {
  color: $primary;
  font-size: 22rpx;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;

  text {
    padding: 6rpx 12rpx;
    background: $bg-color;
    border-radius: 12rpx;
    font-size: 22rpx;

    &.on {
      color: #fff;
      background: $primary;
    }
  }
}

.party,
.review {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  padding: 12rpx 0;
  border-top: 1rpx solid $border-color;
}

.sub,
.review__name {
  color: $text-placeholder;
  font-size: 22rpx;
}

.stars text {
  font-size: 40rpx;
  color: #ddd;
  margin-right: 8rpx;

  &.on {
    color: #ffb300;
  }
}

textarea {
  min-height: 120rpx;
  font-size: 26rpx;
}

.photos {
  display: flex;
  gap: 12rpx;

  image,
  .add {
    width: 120rpx;
    height: 120rpx;
    border-radius: 12rpx;
    background: $bg-color;
  }

  .add {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 48rpx;
    color: $text-placeholder;
  }
}

.btn {
  height: 76rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 38rpx;
  font-size: 28rpx;

  &.primary {
    color: #fff;
    background: $primary;
  }
}
</style>
