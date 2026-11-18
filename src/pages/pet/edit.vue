<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { createPet, updatePet, getPetDetail } from '@/api/pet'
import { uploadFile } from '@/api/request'
import { requireLogin } from '@/utils/permission'
import { chooseAndCompressImage } from '@/utils/platform'
import { usePetStore } from '@/stores/pet'
import type { PetSpecies, VaccineStatus } from '@/types'

const SPECIES_OPTIONS = [
  { label: '狗', value: 'dog' },
  { label: '猫', value: 'cat' },
  { label: '鸟', value: 'bird' },
  { label: '兔', value: 'rabbit' },
  { label: '其他', value: 'other' }
]

const GENDER_OPTIONS = [
  { label: '未知', value: 0 },
  { label: '公', value: 1 },
  { label: '母', value: 2 }
]

const VACCINE_OPTIONS = [
  { label: '未接种', value: 0 },
  { label: '部分接种', value: 1 },
  { label: '已完成', value: 2 }
]

const PERSONALITY_PRESETS = ['粘人', '独立', '活泼', '安静', '亲人', '怕生', '聪明', '贪吃', '护食', '粘人精']

const petStore = usePetStore()
const id = ref(0)
const form = ref({
  name: '',
  avatar: '',
  species: 'dog' as PetSpecies,
  breed: '',
  gender: 0,
  birthday: '',
  weight: undefined as number | undefined,
  photos: [] as string[],
  personality: [] as string[],
  description: '',
  is_neutered: false,
  vaccine_status: 0 as VaccineStatus,
  is_default: false
})
const saving = ref(false)
const customTag = ref('')

const speciesLabel = ref('狗')
const genderLabel = ref('未知')
const vaccineLabel = ref('未接种')

onLoad(async (query) => {
  if (!requireLogin()) return
  if (query?.id) {
    id.value = Number(query.id)
    uni.setNavigationBarTitle({ title: '编辑宠物' })
    const pet = await getPetDetail(id.value)
    form.value = {
      name: pet.name,
      avatar: pet.avatar_url || pet.avatar || '',
      species: pet.species || 'dog',
      breed: pet.breed || '',
      gender: pet.gender ?? 0,
      birthday: pet.birthday || '',
      weight: pet.weight ?? undefined,
      photos: pet.photos || [],
      personality: pet.personality || [],
      description: pet.description || '',
      is_neutered: !!pet.is_neutered,
      vaccine_status: (pet.vaccine_status ?? 0) as VaccineStatus,
      is_default: !!pet.is_default
    }
    speciesLabel.value =
      SPECIES_OPTIONS.find((s) => s.value === form.value.species)?.label || form.value.species
    genderLabel.value =
      GENDER_OPTIONS.find((g) => g.value === form.value.gender)?.label || '未知'
    vaccineLabel.value =
      VACCINE_OPTIONS.find((v) => v.value === form.value.vaccine_status)?.label || '未接种'
  } else {
    uni.setNavigationBarTitle({ title: '添加宠物' })
  }
})

async function onChooseAvatar() {
  try {
    const paths = await chooseAndCompressImage(1)
    const result = await uploadFile(paths[0], { type: 'pet_image' })
    form.value.avatar = result.url
  } catch {
    // ignore
  }
}

async function onAddPhoto() {
  if (form.value.photos.length >= 9) {
    uni.showToast({ title: '最多 9 张照片', icon: 'none' })
    return
  }
  try {
    const remain = 9 - form.value.photos.length
    const paths = await chooseAndCompressImage(remain)
    uni.showLoading({ title: '上传中...', mask: true })
    const urls: string[] = []
    for (const path of paths) {
      const result = await uploadFile(path, { type: 'pet_image' })
      urls.push(result.url)
    }
    form.value.photos = [...form.value.photos, ...urls]
  } catch {
    // ignore
  } finally {
    uni.hideLoading()
  }
}

function removePhoto(index: number) {
  form.value.photos.splice(index, 1)
}

function toggleTag(tag: string) {
  const list = form.value.personality
  const idx = list.indexOf(tag)
  if (idx >= 0) {
    list.splice(idx, 1)
    return
  }
  if (list.length >= 10) {
    uni.showToast({ title: '最多 10 个性格标签', icon: 'none' })
    return
  }
  list.push(tag)
}

function addCustomTag() {
  const tag = customTag.value.trim()
  if (!tag) return
  toggleTag(tag)
  customTag.value = ''
}

function onSpeciesChange(e: { detail: { value: string } }) {
  const opt = SPECIES_OPTIONS[Number(e.detail.value)]
  if (opt) {
    form.value.species = opt.value
    speciesLabel.value = opt.label
  }
}

function onGenderChange(e: { detail: { value: string } }) {
  const opt = GENDER_OPTIONS[Number(e.detail.value)]
  if (opt) {
    form.value.gender = opt.value
    genderLabel.value = opt.label
  }
}

function onVaccineChange(e: { detail: { value: string } }) {
  const opt = VACCINE_OPTIONS[Number(e.detail.value)]
  if (opt) {
    form.value.vaccine_status = opt.value as VaccineStatus
    vaccineLabel.value = opt.label
  }
}

function onBirthdayChange(e: { detail: { value: string } }) {
  form.value.birthday = e.detail.value
}

function onNeuteredChange(e: Event) {
  form.value.is_neutered = !!(e as unknown as { detail?: { value?: boolean } }).detail?.value
}

function onDefaultChange(e: Event) {
  form.value.is_default = !!(e as unknown as { detail?: { value?: boolean } }).detail?.value
}

async function onSave() {
  if (!form.value.name.trim()) {
    uni.showToast({ title: '请输入宠物名字', icon: 'none' })
    return
  }
  saving.value = true
  try {
    const payload = {
      name: form.value.name.trim(),
      species: form.value.species,
      breed: form.value.breed || undefined,
      gender: form.value.gender,
      birthday: form.value.birthday || undefined,
      weight: form.value.weight,
      avatar: form.value.avatar || undefined,
      photos: form.value.photos,
      personality: form.value.personality,
      description: form.value.description.trim() || undefined,
      is_neutered: form.value.is_neutered,
      vaccine_status: form.value.vaccine_status,
      is_default: form.value.is_default
    }
    if (id.value) {
      await updatePet(id.value, payload)
    } else {
      await createPet(payload)
    }
    await petStore.fetchList(true)
    uni.showToast({ title: '保存成功', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 500)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <view class="page edit">
    <view class="avatar-wrap" @tap="onChooseAvatar">
      <image class="avatar" :src="form.avatar || '/static/default-pet.png'" mode="aspectFill" />
      <text class="avatar-tip">更换头像</text>
    </view>

    <view class="form">
      <view class="field">
        <text class="label">名字</text>
        <input v-model="form.name" class="input" maxlength="64" placeholder="请输入名字" />
      </view>
      <view class="field">
        <text class="label">物种</text>
        <picker :range="SPECIES_OPTIONS" range-key="label" @change="onSpeciesChange">
          <view class="input">{{ speciesLabel }}</view>
        </picker>
      </view>
      <view class="field">
        <text class="label">品种</text>
        <input v-model="form.breed" class="input" placeholder="请输入品种" />
      </view>
      <view class="field">
        <text class="label">性别</text>
        <picker :range="GENDER_OPTIONS" range-key="label" @change="onGenderChange">
          <view class="input">{{ genderLabel }}</view>
        </picker>
      </view>
      <view class="field">
        <text class="label">体重(kg)</text>
        <input v-model.number="form.weight" class="input" type="digit" placeholder="可选" />
      </view>
      <view class="field">
        <text class="label">生日</text>
        <picker mode="date" :value="form.birthday" @change="onBirthdayChange">
          <view class="input">{{ form.birthday || '请选择' }}</view>
        </picker>
      </view>
      <view class="field">
        <text class="label">疫苗摘要</text>
        <picker :range="VACCINE_OPTIONS" range-key="label" @change="onVaccineChange">
          <view class="input">{{ vaccineLabel }}</view>
        </picker>
      </view>
      <view class="field">
        <text class="label">已绝育</text>
        <switch :checked="form.is_neutered" color="#4CAF50" @change="onNeuteredChange" />
      </view>
      <view class="field">
        <text class="label">默认名片</text>
        <switch :checked="form.is_default" color="#4CAF50" @change="onDefaultChange" />
      </view>
    </view>

    <view class="block">
      <text class="block__title">一句话介绍</text>
      <textarea
        v-model="form.description"
        class="textarea"
        maxlength="200"
        placeholder="比如：喜欢被摸肚皮的柯基"
        auto-height
      />
    </view>

    <view class="block">
      <text class="block__title">性格标签（最多 10 个）</text>
      <view class="tags">
        <view
          v-for="tag in PERSONALITY_PRESETS"
          :key="tag"
          class="tag"
          :class="{ active: form.personality.includes(tag) }"
          @tap="toggleTag(tag)"
        >
          {{ tag }}
        </view>
        <view
          v-for="tag in form.personality.filter((item) => !PERSONALITY_PRESETS.includes(item))"
          :key="tag"
          class="tag active"
          @tap="toggleTag(tag)"
        >
          {{ tag }}
        </view>
      </view>
      <view class="tag-input">
        <input v-model="customTag" maxlength="8" placeholder="自定义标签" @confirm="addCustomTag" />
        <text class="tag-input__btn" @tap="addCustomTag">添加</text>
      </view>
    </view>

    <view class="block">
      <text class="block__title">照片墙</text>
      <view class="photos">
        <view v-for="(url, index) in form.photos" :key="url" class="photos__item">
          <image :src="url" mode="aspectFill" />
          <text class="photos__del" @tap="removePhoto(index)">×</text>
        </view>
        <view v-if="form.photos.length < 9" class="photos__add" @tap="onAddPhoto">+</view>
      </view>
    </view>

    <view class="save" :class="{ disabled: saving }" @tap="onSave">
      {{ saving ? '保存中...' : '保存' }}
    </view>
  </view>
</template>

<style lang="scss" scoped>
.edit {
  padding: 32rpx 32rpx 80rpx;
}

.avatar-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 32rpx;
}

.avatar {
  width: 140rpx;
  height: 140rpx;
  border-radius: 50%;
  background: #eee;
}

.avatar-tip {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: $primary;
}

.form,
.block {
  background: $white;
  border-radius: $card-radius;
  padding: 8rpx 28rpx;
  margin-bottom: 20rpx;
}

.block {
  padding: 24rpx 28rpx;

  &__title {
    display: block;
    font-size: 28rpx;
    font-weight: 600;
    margin-bottom: 16rpx;
  }
}

.field {
  display: flex;
  align-items: center;
  padding: 24rpx 0;
  border-bottom: 1rpx solid $border-color;

  &:last-child {
    border-bottom: none;
  }
}

.label {
  width: 160rpx;
  font-size: 28rpx;
  flex-shrink: 0;
}

.input {
  flex: 1;
  font-size: 28rpx;
  text-align: right;
  color: $text-primary;
}

.textarea {
  width: 100%;
  min-height: 120rpx;
  font-size: 26rpx;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.tag {
  padding: 8rpx 18rpx;
  border-radius: 24rpx;
  background: $bg-color;
  color: $text-secondary;
  font-size: 24rpx;

  &.active {
    color: #fff;
    background: $primary;
  }
}

.tag-input {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-top: 16rpx;

  input {
    flex: 1;
    height: 64rpx;
    padding: 0 16rpx;
    background: $bg-color;
    border-radius: 12rpx;
    font-size: 24rpx;
  }

  &__btn {
    color: $primary;
    font-size: 24rpx;
  }
}

.photos {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;

  &__item,
  &__add {
    width: 180rpx;
    height: 180rpx;
    border-radius: 12rpx;
    overflow: hidden;
    position: relative;
  }

  &__item image {
    width: 100%;
    height: 100%;
  }

  &__del {
    position: absolute;
    top: 0;
    right: 8rpx;
    color: #fff;
    font-size: 36rpx;
    text-shadow: 0 0 6rpx rgba(0, 0, 0, 0.4);
  }

  &__add {
    display: flex;
    align-items: center;
    justify-content: center;
    background: $bg-color;
    color: $text-placeholder;
    font-size: 56rpx;
  }
}

.save {
  margin-top: 28rpx;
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
