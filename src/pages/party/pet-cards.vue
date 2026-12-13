<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { getPartyPetCards, likePartyPetCard, unlikePartyPetCard } from '@/api/pet'
import { useAuthStore } from '@/stores/auth'
import { PartySocket } from '@/utils/party-socket'
import { PET_CARD_EMOJIS, SPECIES_LABEL, VACCINE_LABEL, parsePartyId } from '@/utils/party'
import type { PartyPetCard } from '@/types/pet-card'
import type { PartySocketEvent } from '@/types/party'

const authStore = useAuthStore()
const partyId = ref(0)
const cards = ref<PartyPetCard[]>([])
const loading = ref(false)
const liking = ref(0)
let socket: PartySocket | null = null

const myUserId = computed(() => authStore.user?.id)

onLoad(async (query) => {
  partyId.value = parsePartyId(query)
  if (!partyId.value) return
  await load()
  socket = new PartySocket(partyId.value, onSocketEvent)
  socket.connect()
})

onUnload(closeSocket)

function closeSocket() {
  socket?.close()
  socket = null
}

async function load() {
  loading.value = true
  try {
    const res = await getPartyPetCards(partyId.value)
    cards.value = res.cards || []
  } catch {
    cards.value = []
  } finally {
    loading.value = false
  }
}

function onSocketEvent(event: PartySocketEvent) {
  if (event.event !== 'pet_card_liked') return
  const card = cards.value.find((item) => item.id === event.pet_id || item.pet_id === event.pet_id)
  if (card) {
    card.like_count = event.total_likes
    if (event.from_user_id === myUserId.value) {
      card.my_liked_emoji = event.emoji
    }
  }
}

function petAvatar(card: PartyPetCard) {
  return card.avatar_url || card.avatar || '/static/default-pet.png'
}

function statusText(status?: string | null) {
  const map: Record<string, string> = {
    checked_in: '已签到',
    CHECKED_IN: '已签到',
    en_route: '已出发',
    EN_ROUTE: '已出发',
    joined: '已参加',
    JOINED: '已参加',
    invited: '已邀请',
    INVITED: '已邀请'
  }
  return status ? map[status] || status : ''
}

async function onLike(card: PartyPetCard, emoji: string) {
  if (liking.value) return
  liking.value = card.id
  try {
    const res =
      card.my_liked_emoji === emoji
        ? await unlikePartyPetCard(partyId.value, card.id)
        : await likePartyPetCard(partyId.value, card.id, emoji)
    card.like_count = res.like_count
    card.my_liked_emoji = res.my_liked_emoji
  } catch {
    // request handles message
  } finally {
    liking.value = 0
  }
}

function preview(card: PartyPetCard) {
  const urls = (card.photos || []).length
    ? card.photos || []
    : [petAvatar(card)]
  uni.previewImage({ urls, current: urls[0] })
}
</script>

<template>
  <view class="page cards">
    <view v-if="loading && !cards.length" class="hint">加载中...</view>
    <view v-else-if="!cards.length" class="hint">还没有宠物名片，先去完善宠物资料吧</view>
    <view v-for="card in cards" :key="card.id" class="card">
      <view class="card__head" @tap="preview(card)">
        <image class="card__avatar" :src="petAvatar(card)" mode="aspectFill" />
        <view class="card__info">
          <view class="card__name-row">
            <text class="card__name">{{ card.name }}</text>
            <text v-if="card.is_default" class="badge">出战</text>
            <text v-if="card.checkin_rank" class="rank">第 {{ card.checkin_rank }} 位签到</text>
          </view>
          <text class="card__meta">
            {{ SPECIES_LABEL[card.species] || card.species }} · {{ card.breed || '品种未填' }}
            <template v-if="card.age_display"> · {{ card.age_display }}</template>
          </text>
          <text class="card__owner">{{ card.owner_nickname || '宠友' }} · {{ statusText(card.member_status) }}</text>
        </view>
      </view>
      <text v-if="card.description" class="card__desc">{{ card.description }}</text>
      <view v-if="card.personality?.length" class="tags">
        <text v-for="tag in card.personality" :key="tag" class="tag">{{ tag }}</text>
      </view>
      <view class="card__extra">
        <text>{{ card.is_neutered ? '已绝育' : '未绝育' }}</text>
        <text>{{ VACCINE_LABEL[card.vaccine_status || 0] }}</text>
        <text>{{ card.like_count }} 赞</text>
      </view>
      <view class="emojis">
        <view
          v-for="emoji in PET_CARD_EMOJIS"
          :key="emoji"
          class="emoji"
          :class="{ active: card.my_liked_emoji === emoji }"
          @tap="onLike(card, emoji)"
        >
          {{ emoji }}
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.cards {
  padding: 24rpx 28rpx 48rpx;
}

.hint {
  padding: 80rpx 0;
  text-align: center;
  color: $text-placeholder;
}

.card {
  padding: 24rpx;
  margin-bottom: 20rpx;
  background: $white;
  border-radius: $card-radius;

  &__head {
    display: flex;
    gap: 16rpx;
  }

  &__avatar {
    width: 112rpx;
    height: 112rpx;
    border-radius: 50%;
    background: #eee;
    flex-shrink: 0;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__name-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8rpx;
  }

  &__name {
    font-size: 32rpx;
    font-weight: 700;
  }

  &__meta,
  &__owner,
  &__desc,
  &__extra {
    display: block;
    margin-top: 8rpx;
    color: $text-secondary;
    font-size: 24rpx;
  }

  &__desc {
    line-height: 1.5;
  }

  &__extra {
    display: flex;
    gap: 20rpx;
  }
}

.badge,
.rank {
  padding: 2rpx 10rpx;
  border-radius: 12rpx;
  font-size: 20rpx;
}

.badge {
  color: $primary;
  background: rgba(76, 175, 80, 0.12);
}

.rank {
  color: #f57c00;
  background: rgba(255, 167, 38, 0.16);
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
  margin-top: 12rpx;
}

.tag {
  padding: 4rpx 12rpx;
  background: $bg-color;
  border-radius: 16rpx;
  font-size: 22rpx;
  color: $text-secondary;
}

.emojis {
  display: flex;
  gap: 12rpx;
  margin-top: 16rpx;
}

.emoji {
  flex: 1;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $bg-color;
  border-radius: 32rpx;
  font-size: 28rpx;

  &.active {
    background: rgba(76, 175, 80, 0.16);
  }
}
</style>
