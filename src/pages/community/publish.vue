<script setup lang="ts">
import { ref } from 'vue'
import { createPost } from '@/api/common'
import { uploadFile } from '@/api/request'
import { requireLogin } from '@/utils/permission'
import { chooseAndCompressImage } from '@/utils/platform'

const title = ref('')
const content = ref('')
const images = ref<string[]>([])
const submitting = ref(false)

async function onChooseImages() {
  if (!requireLogin('/pages/community/publish')) return
  const remain = 9 - images.value.length
  if (remain <= 0) {
    uni.showToast({ title: '最多 9 张图', icon: 'none' })
    return
  }
  try {
    const paths = await chooseAndCompressImage(remain)
    uni.showLoading({ title: '上传中...', mask: true })
    for (const path of paths) {
      const res = await uploadFile(path, { type: 'pet_image' })
      images.value.push(res.url)
    }
  } catch {
    // request / choose 已提示
  } finally {
    uni.hideLoading()
  }
}

function removeImage(index: number) {
  images.value.splice(index, 1)
}

function preview(index: number) {
  uni.previewImage({ urls: images.value, current: images.value[index] })
}

async function onSubmit() {
  if (!requireLogin('/pages/community/publish')) return
  const t = title.value.trim()
  const c = content.value.trim()
  if (!t) {
    uni.showToast({ title: '请输入标题', icon: 'none' })
    return
  }
  if (!c) {
    uni.showToast({ title: '请输入内容', icon: 'none' })
    return
  }
  if (submitting.value) return
  submitting.value = true
  try {
    await createPost({
      title: t,
      content: c,
      images: images.value.length ? images.value : undefined
    })
    uni.showToast({ title: '已发布，等待审核', icon: 'success' })
    setTimeout(() => {
      uni.navigateBack({
        fail: () => uni.switchTab({ url: '/pages/community/index' })
      })
    }, 600)
  } catch {
    // handled
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <view class="page publish">
    <view class="card">
      <input
        v-model="title"
        class="title-input"
        maxlength="40"
        placeholder="标题（会写入正文第一行）"
        placeholder-class="placeholder"
      />
      <textarea
        v-model="content"
        class="content-input"
        maxlength="2000"
        placeholder="分享养宠日常、经验或疑问..."
        placeholder-class="placeholder"
        :auto-height="true"
      />
    </view>

    <view class="images">
      <view v-for="(img, idx) in images" :key="img" class="images__item">
        <image :src="img" mode="aspectFill" class="images__img" @tap="preview(idx)" />
        <view class="images__remove" @tap.stop="removeImage(idx)">×</view>
      </view>
      <view v-if="images.length < 9" class="images__add" @tap="onChooseImages">
        <u-icon name="plus" size="28" color="#999" />
        <text>添加图片</text>
      </view>
    </view>

    <view class="hint">新帖需审核通过后才会出现在公开列表</view>

    <view class="submit" :class="{ disabled: submitting }" @tap="onSubmit">
      {{ submitting ? '发布中...' : '发布' }}
    </view>
  </view>
</template>

<style lang="scss" scoped>
.publish {
  padding: 24rpx 32rpx 48rpx;
}

.card {
  background: $white;
  border-radius: $card-radius;
  padding: 8rpx 28rpx 24rpx;
}

.title-input {
  height: 88rpx;
  font-size: 32rpx;
  font-weight: 600;
  border-bottom: 1rpx solid $border-color;
}

.content-input {
  width: 100%;
  min-height: 280rpx;
  margin-top: 20rpx;
  font-size: 28rpx;
  line-height: 1.6;
}

.placeholder {
  color: $text-placeholder;
}

.images {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 24rpx;

  &__item,
  &__add {
    width: 210rpx;
    height: 210rpx;
    border-radius: 12rpx;
    position: relative;
    overflow: hidden;
  }

  &__img {
    width: 100%;
    height: 100%;
    background: #eee;
  }

  &__remove {
    position: absolute;
    top: 0;
    right: 0;
    width: 44rpx;
    height: 44rpx;
    background: rgba(0, 0, 0, 0.55);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 28rpx;
    border-radius: 0 0 0 12rpx;
  }

  &__add {
    border: 2rpx dashed $border-color;
    background: $white;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8rpx;
    font-size: 22rpx;
    color: $text-placeholder;
  }
}

.hint {
  margin-top: 20rpx;
  font-size: 22rpx;
  color: $text-placeholder;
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

  &.disabled {
    opacity: 0.6;
  }
}
</style>
