<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getPostDetail, likePost, createComment } from '@/api/common'
import { useAuthStore } from '@/stores/auth'
import { requireLogin } from '@/utils/permission'
import type { Post } from '@/types'

interface LocalComment {
  id: number
  content: string
  nickname: string
  created_at: string
}

const authStore = useAuthStore()
const post = ref<Post | null>(null)
const comments = ref<LocalComment[]>([])
const commentText = ref('')
const submitting = ref(false)
const liking = ref(false)

onLoad(async (query) => {
  const id = Number(query?.id)
  if (!id) return
  try {
    post.value = await getPostDetail(id)
  } catch {
    uni.showToast({ title: '加载失败', icon: 'none' })
  }
})

async function onLike() {
  if (!post.value || liking.value) return
  if (!requireLogin()) return
  liking.value = true
  try {
    await likePost(post.value.id)
    post.value.like_count += 1
    uni.showToast({ title: '已点赞', icon: 'success' })
  } catch {
    // handled
  } finally {
    liking.value = false
  }
}

async function onComment() {
  if (!post.value) return
  if (!requireLogin()) return
  const content = commentText.value.trim()
  if (!content) {
    uni.showToast({ title: '请输入评论', icon: 'none' })
    return
  }
  if (submitting.value) return
  submitting.value = true
  try {
    const res = await createComment(post.value.id, content)
    comments.value.unshift({
      id: res.id,
      content,
      nickname: authStore.nickname,
      created_at: new Date().toISOString()
    })
    post.value.comment_count += 1
    commentText.value = ''
    uni.showToast({ title: '评论成功', icon: 'success' })
  } catch {
    // handled
  } finally {
    submitting.value = false
  }
}

function preview(index: number) {
  if (!post.value?.images?.length) return
  uni.previewImage({
    urls: post.value.images,
    current: post.value.images[index]
  })
}
</script>

<template>
  <view class="page detail" v-if="post">
    <view class="body">
      <text class="title">{{ post.title }}</text>
      <text v-if="post.category" class="category">{{ post.category }}</text>
      <text class="content">{{ post.content }}</text>
      <view v-if="post.images?.length" class="images">
        <image
          v-for="(img, idx) in post.images"
          :key="idx"
          class="images__item"
          :src="img"
          mode="aspectFill"
          @tap="preview(idx)"
        />
      </view>
      <view class="meta">
        <text @tap="onLike">赞 {{ post.like_count }}</text>
        <text>评论 {{ post.comment_count }}</text>
      </view>
    </view>

    <view class="comments">
      <text class="comments__title">评论</text>
      <view v-if="!comments.length" class="comments__empty">
        暂无本机新评论展示（后端暂无评论列表接口，提交后会显示在这里）
      </view>
      <view v-for="item in comments" :key="item.id" class="comment">
        <text class="comment__user">{{ item.nickname }}</text>
        <text class="comment__content">{{ item.content }}</text>
      </view>
    </view>

    <view class="composer safe-bottom">
      <input
        v-model="commentText"
        class="composer__input"
        maxlength="200"
        confirm-type="send"
        placeholder="说点什么..."
        @confirm="onComment"
      />
      <view class="composer__btn" :class="{ disabled: submitting }" @tap="onComment">
        发送
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.detail {
  min-height: 100vh;
  background: $bg-color;
  padding-bottom: calc(120rpx + #{$safe-bottom});
}

.body {
  padding: 32rpx;
  background: $white;
}

.title {
  display: block;
  font-size: 36rpx;
  font-weight: 700;
  margin-bottom: 12rpx;
}

.category {
  display: inline-block;
  font-size: 22rpx;
  color: $primary;
  background: rgba(76, 175, 80, 0.12);
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  margin-bottom: 24rpx;
}

.content {
  display: block;
  font-size: 30rpx;
  line-height: 1.7;
  color: $text-primary;
  white-space: pre-wrap;
}

.images {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 24rpx;

  &__item {
    width: 220rpx;
    height: 220rpx;
    border-radius: 12rpx;
    background: #eee;
  }
}

.meta {
  display: flex;
  gap: 32rpx;
  margin-top: 40rpx;
  font-size: 26rpx;
  color: $text-secondary;
}

.comments {
  margin-top: 16rpx;
  padding: 28rpx 32rpx;
  background: $white;

  &__title {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
    margin-bottom: 20rpx;
  }

  &__empty {
    font-size: 24rpx;
    color: $text-placeholder;
    line-height: 1.5;
    padding: 12rpx 0 8rpx;
  }
}

.comment {
  padding: 20rpx 0;
  border-top: 1rpx solid $border-color;

  &__user {
    display: block;
    font-size: 24rpx;
    color: $primary;
    margin-bottom: 8rpx;
  }

  &__content {
    font-size: 28rpx;
    color: $text-primary;
    line-height: 1.5;
  }
}

.composer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx 24rpx;
  background: $white;
  border-top: 1rpx solid $border-color;
  box-sizing: border-box;

  &__input {
    flex: 1;
    height: 72rpx;
    background: $bg-color;
    border-radius: 36rpx;
    padding: 0 28rpx;
    font-size: 28rpx;
  }

  &__btn {
    padding: 0 28rpx;
    height: 64rpx;
    border-radius: 32rpx;
    background: $primary;
    color: #fff;
    display: flex;
    align-items: center;
    font-size: 26rpx;

    &.disabled {
      opacity: 0.55;
    }
  }
}
</style>
