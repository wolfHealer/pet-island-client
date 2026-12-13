<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShareAppMessage, onUnload } from '@dcloudio/uni-app'
import { generatePartyReview, getPartyReview, sharePartyReview } from '@/api/review'
import { useAuthStore } from '@/stores/auth'
import { usePartyStore } from '@/stores/party'
import { parsePartyId } from '@/utils/party'
import type { PartyReview, ReviewSharePlatform } from '@/types/review'

const SHARE_OPTIONS: { label: string; value: ReviewSharePlatform }[] = [
  { label: '微信好友', value: 'wechat_friends' },
  { label: '朋友圈', value: 'wechat_moments' },
  { label: '微博', value: 'weibo' },
  { label: '小红书', value: 'xiaohongshu' },
  { label: '保存图片', value: 'save_image' }
]

const authStore = useAuthStore()
const partyStore = usePartyStore()
const partyId = ref(0)
const review = ref<PartyReview | null>(null)
const loading = ref(false)
const generating = ref(false)
const missing = ref(false)
let pollTimer: ReturnType<typeof setTimeout> | null = null

const isCreator = computed(() => partyStore.current?.creator_id === authStore.user?.id)
const canGenerate = computed(
  () => isCreator.value && (partyStore.current?.status === 2 || !partyStore.current)
)
const stats = computed(() => review.value?.stats || {})
const highlights = computed(() => review.value?.highlights || {})

onLoad(async (query) => {
  partyId.value = parsePartyId(query)
  if (!partyId.value) return
  if (!partyStore.current || partyStore.current.id !== partyId.value) {
    await partyStore.fetchDetail(partyId.value).catch(() => {})
  }
  await load()
})

onUnload(() => {
  if (pollTimer) clearTimeout(pollTimer)
})

onShareAppMessage(() => ({
  title: review.value ? shareTitle() : '宠物聚会回顾',
  path: `/pages/party/review?id=${partyId.value}`,
  imageUrl: review.value?.card_image_url || ''
}))

function shareTitle() {
  const checked = stats.value.total_checked_in || 0
  const pets = stats.value.total_pets || 0
  return `今天和${checked}位铲屎官、${pets}只毛孩子度过了美好的下午！🐾`
}

async function load() {
  loading.value = true
  missing.value = false
  try {
    review.value = await getPartyReview(partyId.value)
    if (review.value?.status === 'generating') {
      generating.value = true
      pollTimer = setTimeout(load, 2500)
    } else {
      generating.value = false
    }
  } catch {
    review.value = null
    missing.value = true
  } finally {
    loading.value = false
  }
}

async function onGenerate() {
  if (generating.value) return
  generating.value = true
  try {
    const result = await generatePartyReview(partyId.value)
    uni.showToast({
      title: result.status === 'completed' ? '回顾已生成' : `正在生成，约 ${result.estimated_seconds || 5} 秒`,
      icon: 'none'
    })
    await load()
  } catch {
    generating.value = false
  }
}

function preview(url: string, urls?: string[]) {
  uni.previewImage({ urls: urls && urls.length ? urls : [url], current: url })
}

async function onShare() {
  if (!review.value || review.value.status !== 'completed') {
    uni.showToast({ title: '回顾尚未生成完成', icon: 'none' })
    return
  }
  uni.showActionSheet({
    itemList: SHARE_OPTIONS.map((item) => item.label),
    success: async (res) => {
      const option = SHARE_OPTIONS[res.tapIndex]
      if (!option) return
      try {
        const result = await sharePartyReview(partyId.value, option.value)
        if (option.value === 'save_image' && result.share_image) {
          preview(result.share_image)
          uni.showToast({ title: '长按图片即可保存', icon: 'none' })
          return
        }
        uni.setClipboardData({
          data: `${result.share_text}\n${result.share_url}`,
          success: () => uni.showToast({ title: '分享文案已复制', icon: 'none' })
        })
      } catch {
        // handled
      }
    }
  })
}
</script>

<template>
  <view class="page review">
    <view v-if="loading" class="hint">加载中...</view>
    <template v-else-if="review">
      <view class="hero">
        <image
          v-if="review.card_image_url"
          class="hero__cover"
          :src="review.card_image_url"
          mode="aspectFill"
          @tap="preview(review.card_image_url)"
        />
        <view class="hero__meta">
          <text class="hero__code">{{ review.party_code || `聚会 #${review.party_id}` }}</text>
          <text class="hero__status">
            {{ review.status === 'completed' ? '已生成' : review.status === 'failed' ? '生成失败' : '生成中' }}
          </text>
        </view>
      </view>

      <view class="card">
        <text class="card__title">本场数据</text>
        <view class="stats">
          <view class="stat"><text>{{ stats.total_invited || 0 }}</text><text>邀请</text></view>
          <view class="stat"><text>{{ stats.total_joined || 0 }}</text><text>参加</text></view>
          <view class="stat"><text>{{ stats.total_checked_in || 0 }}</text><text>签到</text></view>
          <view class="stat"><text>{{ stats.total_pets || 0 }}</text><text>宠物</text></view>
        </view>
        <view class="stats">
          <view class="stat"><text>{{ stats.total_photos || 0 }}</text><text>照片</text></view>
          <view class="stat"><text>{{ stats.total_videos || 0 }}</text><text>视频</text></view>
          <view class="stat"><text>{{ stats.duration_minutes || 0 }}</text><text>分钟</text></view>
          <view class="stat"><text>{{ stats.total_distance_km || 0 }}</text><text>公里</text></view>
        </view>
        <text v-if="review.share_count" class="share-count">已分享 {{ review.share_count }} 次</text>
      </view>

      <view class="card" v-if="highlights.first_checkin || highlights.top_photographer || highlights.most_popular_pet">
        <text class="card__title">高光时刻</text>
        <text v-if="highlights.first_checkin">首位签到：{{ highlights.first_checkin.nickname || '宠友' }}</text>
        <text v-if="highlights.top_photographer">最佳摄影师：{{ highlights.top_photographer.nickname }} · {{ highlights.top_photographer.upload_count }} 张</text>
        <text v-if="highlights.most_popular_pet">人气王：{{ highlights.most_popular_pet.pet_name }} · {{ highlights.most_popular_pet.like_count }} 赞</text>
      </view>

      <view class="card" v-if="review.selected_photos?.length">
        <text class="card__title">精选照片</text>
        <scroll-view scroll-x>
          <view class="photos">
            <image
              v-for="url in review.selected_photos"
              :key="url"
              :src="url"
              mode="aspectFill"
              @tap="preview(url, review.selected_photos)"
            />
          </view>
        </scroll-view>
      </view>

      <view class="card" v-if="review.pet_wall?.length">
        <text class="card__title">名片墙</text>
        <view class="wall">
          <view v-for="pet in review.pet_wall" :key="pet.pet_id" class="wall__item">
            <image :src="pet.avatar_url || '/static/default-pet.png'" mode="aspectFill" />
            <text>{{ pet.name }}</text>
          </view>
        </view>
      </view>

      <view class="card" v-if="review.route_summary">
        <text class="card__title">路线</text>
        <text>总里程 {{ review.route_summary.total_distance_km || 0 }} km</text>
        <text>平均 {{ review.route_summary.avg_speed_kmh || 0 }} km/h</text>
        <image
          v-if="review.route_summary.map_snapshot_url"
          class="route"
          :src="review.route_summary.map_snapshot_url"
          mode="aspectFill"
        />
      </view>

      <view class="actions safe-bottom">
        <view v-if="canGenerate" class="btn ghost" @tap="onGenerate">
          {{ review.status === 'failed' ? '重新生成' : generating ? '生成中...' : '重新生成' }}
        </view>
        <view class="btn primary" @tap="onShare">分享回顾</view>
      </view>
    </template>
    <view v-else class="empty">
      <text>{{ missing ? '回顾尚未生成' : '暂无回顾' }}</text>
      <view v-if="canGenerate" class="btn primary" @tap="onGenerate">
        {{ generating ? '生成中...' : '生成回顾' }}
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.review {
  padding-bottom: 140rpx;
}

.hero__cover,
.route {
  width: 100%;
  height: 360rpx;
  background: #eee;
}

.hero__meta,
.card,
.empty {
  margin: 20rpx 28rpx 0;
}

.hero__meta {
  display: flex;
  justify-content: space-between;
  color: $text-secondary;
  font-size: 24rpx;
}

.card,
.empty {
  padding: 24rpx;
  background: $white;
  border-radius: $card-radius;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  font-size: 26rpx;
  color: $text-secondary;

  &__title {
    color: $text-primary;
    font-size: 30rpx;
    font-weight: 600;
    margin-bottom: 8rpx;
  }
}

.stats {
  display: flex;
  justify-content: space-between;
}

.share-count {
  font-size: 22rpx;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;

  text:first-child {
    font-size: 36rpx;
    font-weight: 700;
    color: $text-primary;
  }
}

.photos {
  display: flex;
  gap: 12rpx;

  image {
    width: 220rpx;
    height: 220rpx;
    border-radius: 12rpx;
    flex-shrink: 0;
  }
}

.wall {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;

  &__item {
    width: 140rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8rpx;
    font-size: 22rpx;

    image {
      width: 96rpx;
      height: 96rpx;
      border-radius: 50%;
      background: #eee;
    }
  }
}

.empty,
.hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24rpx;
  padding: 80rpx 32rpx;
  color: $text-placeholder;
}

.actions {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  gap: 16rpx;
  padding: 16rpx 24rpx;
  background: $white;
}

.btn {
  flex: 1;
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

  &.ghost {
    color: $primary;
    border: 1rpx solid $primary;
  }
}
</style>
