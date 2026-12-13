<script setup lang="ts">
import { computed } from 'vue'
import { formatDistance } from '@/utils/location'
import { memberStatusText, partyStatusText } from '@/utils/party'
import type { PartyBrief } from '@/types/party'

const props = defineProps<{
  party: PartyBrief
}>()

defineEmits<{
  click: [party: PartyBrief]
}>()

const statusText = computed(() => {
  if (props.party.status === 2 || props.party.status === 3) {
    return partyStatusText(props.party.status)
  }
  if (props.party.my_status) return memberStatusText(props.party.my_status)
  return partyStatusText(props.party.status) || '进行中'
})
</script>

<template>
  <view class="party-card" @tap="$emit('click', party)">
    <view class="party-card__head">
      <text class="party-card__title">{{ party.title }}</text>
      <text class="party-card__status">{{ statusText }}</text>
    </view>
    <view class="party-card__line">
      <u-icon name="map" size="15" color="#888" />
      <text>{{ party.location_name }}</text>
    </view>
    <view class="party-card__meta">
      <text v-if="party.distance_m != null">距你 {{ formatDistance(party.distance_m) }}</text>
      <text v-if="party.member_count != null">{{ party.member_count }} 人参加</text>
      <text v-if="party.start_time">{{ party.start_time.replace('T', ' ').slice(0, 16) }}</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.party-card {
  padding: 26rpx;
  margin-bottom: 18rpx;
  background: $white;
  border-radius: $card-radius;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16rpx;
  }

  &__title {
    flex: 1;
    font-size: 30rpx;
    font-weight: 600;
  }

  &__status {
    color: $primary;
    background: rgba(76, 175, 80, 0.1);
    border-radius: 20rpx;
    padding: 6rpx 14rpx;
    font-size: 22rpx;
  }

  &__line {
    display: flex;
    align-items: center;
    gap: 8rpx;
    margin-top: 18rpx;
    color: $text-secondary;
    font-size: 25rpx;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 20rpx;
    margin-top: 15rpx;
    color: $text-placeholder;
    font-size: 22rpx;
  }
}
</style>
