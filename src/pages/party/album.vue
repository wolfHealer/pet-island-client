<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import {
  addAlbumComment,
  deleteAlbumComment,
  deleteAlbumMedia,
  getAlbumComments,
  getPartyAlbum,
  likeAlbumMedia,
  unlikeAlbumMedia
} from '@/api/album'
import { useAuthStore } from '@/stores/auth'
import { usePartyStore } from '@/stores/party'
import { PartySocket } from '@/utils/party-socket'
import { chooseAlbumPhoto, chooseAlbumVideo, uploadPartyAlbumMedia } from '@/utils/album-upload'
import { parsePartyId } from '@/utils/party'
import type { AlbumComment, AlbumMedia, AlbumSummary } from '@/types/album'
import type { PartySocketEvent } from '@/types/party'

const authStore = useAuthStore()
const partyStore = usePartyStore()
const partyId = ref(0)
const list = ref<AlbumMedia[]>([])
const album = ref<AlbumSummary>({ total_photos: 0, total_videos: 0 })
const total = ref(0)
const page = ref(1)
const loading = ref(false)
const finished = ref(false)
const uploading = ref(false)
const filter = ref<'all' | 'photo' | 'video'>('all')
const comments = ref<AlbumComment[]>([])
const commentMedia = ref<AlbumMedia | null>(null)
const commentText = ref('')
const sendingComment = ref(false)
const playingVideo = ref('')
let socket: PartySocket | null = null

const checkedIn = computed(() => partyStore.current?.my_status === 'CHECKED_IN')
const isCreator = computed(() => partyStore.current?.creator_id === authStore.user?.id)
const myUserId = computed(() => authStore.user?.id)

onLoad(async (query) => {
  partyId.value = parsePartyId(query)
  if (!partyId.value) return
  if (!partyStore.current || partyStore.current.id !== partyId.value) {
    await partyStore.fetchDetail(partyId.value).catch(() => {})
  }
  await load(true)
  socket = new PartySocket(partyId.value, onSocketEvent)
  socket.connect()
})

onUnload(closeSocket)

function closeSocket() {
  socket?.close()
  socket = null
}

async function load(reset = false) {
  if (loading.value) return
  if (reset) {
    page.value = 1
    finished.value = false
  }
  loading.value = true
  try {
    const res = await getPartyAlbum(partyId.value, {
      page: page.value,
      page_size: 20,
      media_type: filter.value === 'all' ? undefined : filter.value
    })
    album.value = res.album || album.value
    total.value = res.total || 0
    const items = (res.list || []).filter((item) => item.status !== 0 && item.status !== 'deleted')
    list.value = reset ? items : [...list.value, ...items]
    if (items.length < 20) finished.value = true
    else page.value += 1
  } catch {
    if (reset) list.value = []
  } finally {
    loading.value = false
  }
}

function changeFilter(value: 'all' | 'photo' | 'video') {
  if (filter.value === value) return
  filter.value = value
  load(true)
}

function onSocketEvent(event: PartySocketEvent) {
  if (event.event === 'new_media') {
    load(true)
    return
  }
  if (event.event === 'media_liked') {
    const item = list.value.find((media) => media.media_id === event.media_id)
    if (item) item.like_count = event.like_count
  }
}

function coverOf(item: AlbumMedia) {
  return item.thumbnail_url || item.url
}

function preview(item: AlbumMedia) {
  if (item.media_type === 'video') {
    playingVideo.value = item.url
    return
  }
  const urls = list.value.filter((media) => media.media_type === 'photo').map((media) => media.url)
  uni.previewImage({ urls, current: item.url })
}

async function toggleLike(item: AlbumMedia) {
  try {
    const res = item.my_liked
      ? await unlikeAlbumMedia(partyId.value, item.media_id)
      : await likeAlbumMedia(partyId.value, item.media_id)
    item.like_count = res.like_count
    item.my_liked = res.my_liked
  } catch {
    // handled
  }
}

async function onUpload(type: 'photo' | 'video') {
  if (!checkedIn.value) {
    uni.showToast({ title: '签到后才能上传', icon: 'none' })
    return
  }
  if (uploading.value) return
  uploading.value = true
  try {
    if (type === 'photo') {
      const file = await chooseAlbumPhoto()
      uni.showLoading({ title: '上传中...', mask: true })
      await uploadPartyAlbumMedia(partyId.value, file.path, 'photo', { fileSize: file.size })
    } else {
      const file = await chooseAlbumVideo()
      uni.showLoading({ title: '上传中...', mask: true })
      await uploadPartyAlbumMedia(partyId.value, file.path, 'video', {
        duration: file.duration,
        width: file.width,
        height: file.height,
        fileSize: file.size
      })
    }
    uni.showToast({ title: '已加入相册', icon: 'success' })
    await load(true)
  } catch {
    // handled
  } finally {
    uni.hideLoading()
    uploading.value = false
  }
}

function canDelete(item: AlbumMedia) {
  return item.uploader?.user_id === myUserId.value || isCreator.value
}

function onDelete(item: AlbumMedia) {
  uni.showModal({
    title: '删除这张内容？',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await deleteAlbumMedia(partyId.value, item.media_id)
        list.value = list.value.filter((media) => media.media_id !== item.media_id)
        uni.showToast({ title: '已删除', icon: 'success' })
      } catch {
        // handled
      }
    }
  })
}

async function openComments(item: AlbumMedia) {
  commentMedia.value = item
  commentText.value = ''
  try {
    const res = await getAlbumComments(partyId.value, item.media_id)
    comments.value = res.items || []
  } catch {
    comments.value = []
  }
}

function closeComments() {
  commentMedia.value = null
  comments.value = []
}

function canDeleteComment(item: AlbumComment) {
  return item.user_id === myUserId.value || isCreator.value
}

function onDeleteComment(item: AlbumComment) {
  const media = commentMedia.value
  if (!media || !canDeleteComment(item)) return
  uni.showModal({
    title: '删除这条评论？',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await deleteAlbumComment(partyId.value, media.media_id, item.id)
        comments.value = comments.value.filter((row) => row.id !== item.id)
        media.comment_count = Math.max((media.comment_count || 1) - 1, 0)
      } catch {
        // handled
      }
    }
  })
}

async function sendComment() {
  const media = commentMedia.value
  const content = commentText.value.trim()
  if (!media || !content || sendingComment.value) return
  sendingComment.value = true
  try {
    await addAlbumComment(partyId.value, media.media_id, content)
    commentText.value = ''
    media.comment_count += 1
    await openComments(media)
  } catch {
    // handled
  } finally {
    sendingComment.value = false
  }
}
</script>

<template>
  <view class="page album">
    <view class="summary">
      <text>照片 {{ album.total_photos }} · 视频 {{ album.total_videos }} · 共 {{ total }}</text>
      <text v-if="!checkedIn" class="tip">签到后可上传</text>
    </view>

    <view class="filters">
      <text :class="{ active: filter === 'all' }" @tap="changeFilter('all')">全部</text>
      <text :class="{ active: filter === 'photo' }" @tap="changeFilter('photo')">照片</text>
      <text :class="{ active: filter === 'video' }" @tap="changeFilter('video')">视频</text>
    </view>

    <view class="grid">
      <view v-for="item in list" :key="item.media_id" class="cell">
        <image class="cell__cover" :src="coverOf(item)" mode="aspectFill" @tap="preview(item)" />
        <text v-if="item.media_type === 'video'" class="cell__badge">视频</text>
        <text v-if="item.status === 2 || item.status === 'reviewing'" class="cell__badge review">审核中</text>
        <view class="cell__bar">
          <text @tap="toggleLike(item)">{{ item.my_liked ? '♥' : '♡' }} {{ item.like_count }}</text>
          <text @tap="openComments(item)">评论 {{ item.comment_count }}</text>
          <text v-if="canDelete(item)" class="danger" @tap="onDelete(item)">删除</text>
        </view>
      </view>
    </view>
    <view v-if="!list.length && !loading" class="empty">还没有人上传照片</view>
    <view v-if="!finished && list.length" class="more" @tap="load()">加载更多</view>

    <view class="fab safe-bottom">
      <view class="fab__btn" @tap="onUpload('photo')">传照片</view>
      <view class="fab__btn ghost" @tap="onUpload('video')">传视频</view>
    </view>

    <view v-if="playingVideo" class="mask" @tap="playingVideo = ''">
      <video class="player" :src="playingVideo" controls autoplay @tap.stop />
    </view>

    <view v-if="commentMedia" class="mask" @tap="closeComments">
      <view class="sheet" @tap.stop>
        <text class="sheet__title">评论</text>
        <scroll-view scroll-y class="sheet__list">
          <view v-for="item in comments" :key="item.id" class="comment">
            <view class="comment__head">
              <text class="comment__name">{{ item.nickname || '宠友' }}</text>
              <text v-if="canDeleteComment(item)" class="danger" @tap="onDeleteComment(item)">删除</text>
            </view>
            <text>{{ item.content }}</text>
          </view>
          <view v-if="!comments.length" class="empty">还没有评论</view>
        </scroll-view>
        <view class="sheet__input">
          <input v-model="commentText" maxlength="200" placeholder="说点什么" confirm-type="send" @confirm="sendComment" />
          <text @tap="sendComment">发送</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.album {
  padding: 20rpx 24rpx 160rpx;
}

.summary,
.filters {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
  color: $text-secondary;
  font-size: 24rpx;
}

.tip {
  color: #f57c00;
}

.filters text {
  padding: 8rpx 18rpx;
  border-radius: 20rpx;

  &.active {
    color: #fff;
    background: $primary;
  }
}

.grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.cell {
  width: 48%;
  background: $white;
  border-radius: 12rpx;
  overflow: hidden;
  position: relative;

  &__cover {
    width: 100%;
    height: 280rpx;
    background: #eee;
  }

  &__badge {
    position: absolute;
    top: 12rpx;
    left: 12rpx;
    padding: 4rpx 10rpx;
    color: #fff;
    background: rgba(0, 0, 0, 0.45);
    border-radius: 8rpx;
    font-size: 20rpx;

    &.review {
      left: auto;
      right: 12rpx;
      background: rgba(245, 124, 0, 0.85);
    }
  }

  &__bar {
    display: flex;
    justify-content: space-between;
    padding: 12rpx 14rpx;
    font-size: 22rpx;
    color: $text-secondary;
  }
}

.danger {
  color: $danger;
}

.empty,
.more {
  padding: 32rpx 0;
  text-align: center;
  color: $text-placeholder;
  font-size: 24rpx;
}

.fab {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  gap: 16rpx;
  padding: 16rpx 24rpx;
  background: $white;
  border-top: 1rpx solid $border-color;

  &__btn {
    flex: 1;
    height: 72rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    background: $primary;
    border-radius: 36rpx;
    font-size: 26rpx;

    &.ghost {
      color: $primary;
      background: #fff;
      border: 1rpx solid $primary;
    }
  }
}

.mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: flex-end;
  z-index: 30;
}

.sheet {
  width: 100%;
  max-height: 70vh;
  background: $white;
  border-radius: 24rpx 24rpx 0 0;
  padding: 24rpx;

  &__title {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
    margin-bottom: 12rpx;
  }

  &__list {
    max-height: 46vh;
  }

  &__input {
    display: flex;
    align-items: center;
    gap: 12rpx;
    margin-top: 12rpx;

    input {
      flex: 1;
      height: 72rpx;
      padding: 0 16rpx;
      background: $bg-color;
      border-radius: 12rpx;
    }

    text {
      color: $primary;
    }
  }
}

.player {
  width: 100%;
  height: 420rpx;
  background: #000;
}

.comment {
  padding: 16rpx 0;
  border-bottom: 1rpx solid $border-color;
  font-size: 26rpx;

  &__head {
    display: flex;
    justify-content: space-between;
    margin-bottom: 6rpx;
  }

  &__name {
    color: $text-placeholder;
    font-size: 22rpx;
  }
}
</style>
