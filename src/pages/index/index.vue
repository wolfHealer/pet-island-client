<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { usePetStore } from '@/stores/pet'
import { useMessageStore } from '@/stores/message'
import { getArticles, getHospitals, getNotifications } from '@/api/common'
import { requireLogin } from '@/utils/permission'
import PetCard from '@/components/PetCard.vue'
import ArticleCard from '@/components/ArticleCard.vue'
import Empty from '@/components/Empty.vue'
import type { Article, Hospital, PetListItem } from '@/types'

const authStore = useAuthStore()
const appStore = useAppStore()
const petStore = usePetStore()
const messageStore = useMessageStore()

const articles = ref<Article[]>([])
const hospitals = ref<Hospital[]>([])
const loading = ref(false)

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 12) return '早上好'
  if (h < 18) return '下午好'
  return '晚上好'
})

onShow(() => {
  loadData()
})

async function loadData() {
  loading.value = true
  try {
    if (authStore.isLoggedIn) {
      await petStore.fetchList().catch(() => {})
      try {
        const noti = await getNotifications({ page: 1, size: 5 })
        messageStore.setNotifications(noti?.items || [])
      } catch {
        // optional
      }
    }

    const [articleRes, hospitalRes] = await Promise.allSettled([
      getArticles({ page: 1, size: 5 }),
      getHospitals({ page: 1, size: 3 })
    ])

    if (articleRes.status === 'fulfilled') {
      articles.value = articleRes.value?.items || []
    }
    if (hospitalRes.status === 'fulfilled') {
      hospitals.value = hospitalRes.value?.items || []
    }
  } finally {
    loading.value = false
  }
}

function goPets() {
  if (!requireLogin('/pages/pet/list')) return
  uni.navigateTo({ url: '/pages/pet/list' })
}

function goPetDetail(pet: PetListItem) {
  uni.navigateTo({ url: `/pages/pet/detail?id=${pet.id}` })
}

function goAI() {
  if (!requireLogin('/pages/ai/chat')) return
  uni.navigateTo({ url: '/pages/ai/chat' })
}

function goMedical() {
  uni.switchTab({ url: '/pages/medical/index' })
}

function goArticle(article: Article) {
  uni.navigateTo({ url: `/pages/article/detail?id=${article.id}` })
}

function goLogin() {
  uni.navigateTo({ url: '/pages/auth/login' })
}
</script>

<template>
  <view class="home page">
    <view class="home__header" :style="{ paddingTop: appStore.statusBarHeight + 12 + 'px' }">
      <view class="home__greet">
        <text class="home__hello">{{ greeting }}，{{ authStore.isLoggedIn ? authStore.nickname : '宠主' }}</text>
        <text class="home__tip">守护每一份毛茸茸的健康</text>
      </view>
      <view class="home__ai" @tap="goAI">
        <u-icon name="chat" color="#fff" size="22" />
        <text>AI助手</text>
      </view>
    </view>

    <view class="home__section">
      <view class="section-head">
        <text class="section-title">我的宠物</text>
        <text class="section-more" @tap="goPets">全部</text>
      </view>

      <view v-if="!authStore.isLoggedIn" class="login-tip" @tap="goLogin">
        <text>登录后管理宠物档案</text>
        <text class="text-primary">去登录 ›</text>
      </view>
      <template v-else>
        <PetCard
          v-for="pet in petStore.list.slice(0, 3)"
          :key="pet.id"
          :pet="pet"
          @click="goPetDetail"
        />
        <Empty v-if="!petStore.list.length" text="还没有添加宠物">
          <view class="add-btn" @tap="goPets">添加宠物</view>
        </Empty>
      </template>
    </view>

    <view v-if="messageStore.notifications.length" class="home__section">
      <view class="section-head">
        <text class="section-title">消息通知</text>
      </view>
      <view
        v-for="item in messageStore.notifications.slice(0, 3)"
        :key="item.id"
        class="notice-item"
      >
        <text class="notice-item__title">{{ item.title }}</text>
        <text class="notice-item__desc">{{ item.content }}</text>
      </view>
    </view>

    <view class="home__section">
      <view class="section-head">
        <text class="section-title">推荐文章</text>
      </view>
      <ArticleCard v-for="a in articles" :key="a.id" :article="a" @click="goArticle" />
      <Empty v-if="!articles.length" text="暂无推荐文章" />
    </view>

    <view class="home__section safe-bottom">
      <view class="section-head">
        <text class="section-title">附近医院</text>
        <text class="section-more" @tap="goMedical">更多</text>
      </view>
      <view v-for="h in hospitals" :key="h.id" class="hospital-item" @tap="goMedical">
        <view class="hospital-item__info">
          <text class="hospital-item__name">{{ h.name }}</text>
          <text class="hospital-item__addr">{{ h.address || h.city || '' }}</text>
        </view>
      </view>
      <Empty v-if="!hospitals.length" text="暂无附近医院" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.home {
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding: 24rpx 32rpx 40rpx;
    background: linear-gradient(135deg, #4caf50 0%, #66bb6a 100%);
    color: #fff;
    border-radius: 0 0 32rpx 32rpx;
  }

  &__hello {
    display: block;
    font-size: 36rpx;
    font-weight: 700;
  }

  &__tip {
    display: block;
    margin-top: 8rpx;
    font-size: 24rpx;
    opacity: 0.9;
  }

  &__ai {
    display: flex;
    align-items: center;
    gap: 8rpx;
    background: rgba(255, 255, 255, 0.22);
    padding: 12rpx 20rpx;
    border-radius: 32rpx;
    font-size: 24rpx;
  }

  &__section {
    padding: 24rpx 32rpx 0;
  }
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: 600;
}

.section-more {
  font-size: 24rpx;
  color: $text-placeholder;
}

.login-tip {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 32rpx;
  background: $white;
  border-radius: $card-radius;
  color: $text-secondary;
}

.add-btn {
  margin-top: 24rpx;
  padding: 16rpx 40rpx;
  background: $primary;
  color: #fff;
  border-radius: 32rpx;
  font-size: 26rpx;
}

.notice-item {
  background: $white;
  border-radius: $card-radius;
  padding: 24rpx;
  margin-bottom: 16rpx;

  &__title {
    display: block;
    font-size: 28rpx;
    font-weight: 500;
  }

  &__desc {
    display: block;
    margin-top: 8rpx;
    font-size: 24rpx;
    color: $text-secondary;
  }
}

.hospital-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx;
  background: $white;
  border-radius: $card-radius;
  margin-bottom: 16rpx;

  &__name {
    display: block;
    font-size: 28rpx;
    font-weight: 500;
  }

  &__addr {
    display: block;
    margin-top: 8rpx;
    font-size: 22rpx;
    color: $text-placeholder;
  }
}
</style>
