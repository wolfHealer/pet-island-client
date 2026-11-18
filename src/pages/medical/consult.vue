<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { requireLogin } from '@/utils/permission'

const content = ref('')
const doctorId = ref('')

onLoad((query) => {
  if (!requireLogin('/pages/medical/consult')) return
  if (query?.doctorId) doctorId.value = query.doctorId as string
})

function submit() {
  if (!content.value.trim()) {
    uni.showToast({ title: '请输入咨询内容', icon: 'none' })
    return
  }
  uni.showToast({ title: '已提交，医生将尽快回复', icon: 'success' })
  content.value = ''
}
</script>

<template>
  <view class="page consult">
    <view class="tip">描述宠物症状、年龄、体重等信息，便于医生快速判断</view>
    <textarea
      v-model="content"
      class="textarea"
      maxlength="500"
      placeholder="请详细描述问题..."
    />
    <view class="submit" @tap="submit">提交咨询</view>
  </view>
</template>

<style lang="scss" scoped>
.consult {
  padding: 32rpx;
}

.tip {
  font-size: 24rpx;
  color: $text-secondary;
  margin-bottom: 20rpx;
}

.textarea {
  width: 100%;
  min-height: 320rpx;
  background: $white;
  border-radius: $card-radius;
  padding: 24rpx;
  box-sizing: border-box;
  font-size: 28rpx;
}

.submit {
  margin-top: 40rpx;
  height: 88rpx;
  border-radius: 44rpx;
  background: $primary;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30rpx;
  font-weight: 600;
}
</style>
