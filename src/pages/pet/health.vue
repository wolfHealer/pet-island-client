<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import {
  addPetHealthRecord,
  addPetMedication,
  addPetReminder,
  addPetVaccine,
  addPetWeightLog,
  deletePetMedication,
  deletePetReminder,
  deletePetVaccine,
  getPetHealthRecords,
  getPetMedications,
  getPetReminders,
  getPetVaccines,
  getPetWeightLogs,
  updatePetMedication,
  updatePetReminder,
  updatePetVaccine
} from '@/api/pet'
import { usePetStore } from '@/stores/pet'
import { requireLogin } from '@/utils/permission'
import {
  formatDateTime,
  HEALTH_TYPE_LABEL,
  joinDateTime,
  MEDICATION_STATUS_LABEL,
  nowDateTime,
  REMIND_TYPE_LABEL,
  REMINDER_STATUS_LABEL,
  splitDateTime,
  todayDate,
  unwrapItems,
  VACCINE_RECORD_LABEL,
  WEIGHT_SOURCE_LABEL
} from '@/utils/pet-health'
import type { HealthRecord, HealthRecordType } from '@/types'
import type {
  MedicationStatus,
  PetMedication,
  PetReminder,
  PetVaccine,
  PetWeightLog,
  ReminderStatus,
  ReminderType,
  VaccineRecordStatus,
  WeightLogSource
} from '@/types/health'

type TabKey = 'record' | 'vaccine' | 'weight' | 'med' | 'remind'

const TABS: { key: TabKey; label: string }[] = [
  { key: 'record', label: '体检' },
  { key: 'vaccine', label: '疫苗' },
  { key: 'weight', label: '体重' },
  { key: 'med', label: '用药' },
  { key: 'remind', label: '提醒' }
]

const RECORD_TYPE_OPTIONS: { label: string; value: HealthRecordType }[] = [
  { label: '体检', value: 'check' },
  { label: '疾病', value: 'disease' }
]

const VACCINE_STATUS_OPTIONS: { label: string; value: VaccineRecordStatus }[] = [
  { label: '计划', value: 0 },
  { label: '已接种', value: 1 },
  { label: '逾期', value: 2 }
]

const WEIGHT_SOURCE_OPTIONS: { label: string; value: WeightLogSource }[] = [
  { label: '主人', value: 1 },
  { label: '医院', value: 2 },
  { label: '设备', value: 3 }
]

const MED_STATUS_OPTIONS: { label: string; value: MedicationStatus }[] = [
  { label: '进行中', value: 1 },
  { label: '已停', value: 2 }
]

const REMIND_TYPE_OPTIONS: { label: string; value: ReminderType }[] = [
  { label: '疫苗', value: 'vaccine' },
  { label: '驱虫', value: 'deworm' },
  { label: '用药', value: 'med' },
  { label: '体检', value: 'checkup' }
]

const REMIND_STATUS_OPTIONS: { label: string; value: ReminderStatus }[] = [
  { label: '待提醒', value: 0 },
  { label: '已提醒', value: 1 },
  { label: '已完成', value: 2 },
  { label: '忽略', value: 3 }
]

const petStore = usePetStore()
const petId = ref(0)
const petName = ref('')
const tab = ref<TabKey>('record')
const loading = ref(false)
const saving = ref(false)
const sheetOpen = ref(false)
const editingId = ref(0)
const remindFilter = ref<ReminderStatus | -1>(-1)

const records = ref<HealthRecord[]>([])
const vaccines = ref<PetVaccine[]>([])
const weights = ref<PetWeightLog[]>([])
const medications = ref<PetMedication[]>([])
const reminders = ref<PetReminder[]>([])

const form = ref({
  type: 'check' as HealthRecordType,
  title: '',
  content: '',
  date: todayDate(),
  vaccine_name: '',
  inject_date: '',
  next_date: '',
  hospital: '',
  batch_no: '',
  vaccine_status: 1 as VaccineRecordStatus,
  weight: undefined as number | undefined,
  measured_date: todayDate(),
  measured_time: '10:00',
  source: 1 as WeightLogSource,
  drug_name: '',
  dosage: '',
  frequency: '',
  start_date: todayDate(),
  end_date: '',
  med_status: 1 as MedicationStatus,
  remind_type: 'vaccine' as ReminderType,
  ref_id: 0,
  remind_date: todayDate(),
  remind_time: '09:00',
  remind_status: 0 as ReminderStatus
})

const sheetTitle = computed(() => {
  const creating = !editingId.value
  const map: Record<TabKey, string> = {
    record: creating ? '新增体检/疾病' : '编辑记录',
    vaccine: creating ? '新增疫苗' : '编辑疫苗',
    weight: '记录体重',
    med: creating ? '新增用药' : '编辑用药',
    remind: creating ? '新增提醒' : '编辑提醒'
  }
  return map[tab.value]
})

const refOptions = computed(() => {
  if (form.value.remind_type === 'vaccine') {
    return vaccines.value.map((item) => ({ id: item.id, label: item.vaccine_name }))
  }
  if (form.value.remind_type === 'med') {
    return medications.value.map((item) => ({ id: item.id, label: item.drug_name }))
  }
  if (form.value.remind_type === 'checkup') {
    return records.value
      .filter((item) => item.type === 'check')
      .map((item) => ({ id: item.id, label: `${item.title} ${item.date}` }))
  }
  return []
})

const selectedRefLabel = computed(() => {
  if (!form.value.ref_id) return '不关联'
  return refOptions.value.find((item) => item.id === form.value.ref_id)?.label || '不关联'
})

const emptyText = computed(() => {
  const map: Record<TabKey, string> = {
    record: '暂无体检或疾病记录',
    vaccine: '暂无疫苗记录',
    weight: '暂无体重记录',
    med: '暂无用药记录',
    remind: '暂无提醒'
  }
  return map[tab.value]
})

onLoad(async (query) => {
  if (!requireLogin()) return
  petId.value = Number(query?.id)
  const nextTab = query?.tab as TabKey | undefined
  if (nextTab && TABS.some((item) => item.key === nextTab)) {
    tab.value = nextTab
  }
  if (!petId.value) {
    uni.showToast({ title: '缺少宠物信息', icon: 'none' })
    setTimeout(() => uni.navigateBack(), 400)
    return
  }
  const cached = petStore.mine.find((item) => item.id === petId.value)
  petName.value = cached?.name || ''
  if (petName.value) {
    uni.setNavigationBarTitle({ title: `${petName.value}的健康档案` })
  }
  await loadTab(tab.value)
})

function confirmDelete(content: string) {
  return new Promise<boolean>((resolve) => {
    uni.showModal({
      title: '确认删除',
      content,
      success: (res) => resolve(!!res.confirm)
    })
  })
}

async function loadTab(key: TabKey) {
  if (!petId.value) return
  loading.value = true
  try {
    if (key === 'record') {
      records.value = unwrapItems(await getPetHealthRecords(petId.value))
    } else if (key === 'vaccine') {
      vaccines.value = unwrapItems(await getPetVaccines(petId.value))
    } else if (key === 'weight') {
      weights.value = unwrapItems(await getPetWeightLogs(petId.value))
    } else if (key === 'med') {
      medications.value = unwrapItems(await getPetMedications(petId.value))
    } else {
      const status = remindFilter.value === -1 ? undefined : remindFilter.value
      reminders.value = unwrapItems(await getPetReminders(petId.value, status))
    }
  } catch {
    uni.showToast({ title: '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

function switchTab(key: TabKey) {
  if (tab.value === key) return
  tab.value = key
  loadTab(key)
}

function setRemindFilter(status: ReminderStatus | -1) {
  remindFilter.value = status
  loadTab('remind')
}

function resetForm() {
  const now = splitDateTime(nowDateTime())
  form.value = {
    type: 'check',
    title: '',
    content: '',
    date: todayDate(),
    vaccine_name: '',
    inject_date: '',
    next_date: '',
    hospital: '',
    batch_no: '',
    vaccine_status: 1,
    weight: undefined,
    measured_date: now.date || todayDate(),
    measured_time: now.time,
    source: 1,
    drug_name: '',
    dosage: '',
    frequency: '',
    start_date: todayDate(),
    end_date: '',
    med_status: 1,
    remind_type: 'vaccine',
    ref_id: 0,
    remind_date: todayDate(),
    remind_time: '09:00',
    remind_status: 0
  }
}

async function openCreate() {
  editingId.value = 0
  resetForm()
  if (tab.value === 'remind') await ensureRefLists()
  sheetOpen.value = true
}

function closeSheet() {
  sheetOpen.value = false
}

function openEditVaccine(item: PetVaccine) {
  resetForm()
  editingId.value = item.id
  form.value.vaccine_name = item.vaccine_name
  form.value.inject_date = item.inject_date || ''
  form.value.next_date = item.next_date || ''
  form.value.hospital = item.hospital || ''
  form.value.batch_no = item.batch_no || ''
  form.value.vaccine_status = item.status
  sheetOpen.value = true
}

function openEditMed(item: PetMedication) {
  resetForm()
  editingId.value = item.id
  form.value.drug_name = item.drug_name
  form.value.dosage = item.dosage || ''
  form.value.frequency = item.frequency || ''
  form.value.start_date = item.start_date || todayDate()
  form.value.end_date = item.end_date || ''
  form.value.med_status = item.status
  sheetOpen.value = true
}

async function openEditRemind(item: PetReminder) {
  resetForm()
  editingId.value = item.id
  const at = splitDateTime(item.remind_at)
  form.value.remind_type = item.remind_type
  form.value.ref_id = item.ref_id || 0
  form.value.remind_date = at.date || todayDate()
  form.value.remind_time = at.time
  form.value.remind_status = item.status
  await ensureRefLists()
  sheetOpen.value = true
}

async function ensureRefLists() {
  if (form.value.remind_type === 'vaccine' && !vaccines.value.length) {
    vaccines.value = unwrapItems(await getPetVaccines(petId.value))
  }
  if (form.value.remind_type === 'med' && !medications.value.length) {
    medications.value = unwrapItems(await getPetMedications(petId.value))
  }
  if (form.value.remind_type === 'checkup' && !records.value.length) {
    records.value = unwrapItems(await getPetHealthRecords(petId.value))
  }
}

async function onRecordTypeChange(e: { detail: { value: string } }) {
  const opt = RECORD_TYPE_OPTIONS[Number(e.detail.value)]
  if (opt) form.value.type = opt.value
}

function onVaccineStatusChange(e: { detail: { value: string } }) {
  const opt = VACCINE_STATUS_OPTIONS[Number(e.detail.value)]
  if (opt) form.value.vaccine_status = opt.value
}

function onWeightSourceChange(e: { detail: { value: string } }) {
  const opt = WEIGHT_SOURCE_OPTIONS[Number(e.detail.value)]
  if (opt) form.value.source = opt.value
}

function onMedStatusChange(e: { detail: { value: string } }) {
  const opt = MED_STATUS_OPTIONS[Number(e.detail.value)]
  if (opt) form.value.med_status = opt.value
}

async function onRemindTypeChange(e: { detail: { value: string } }) {
  const opt = REMIND_TYPE_OPTIONS[Number(e.detail.value)]
  if (!opt) return
  form.value.remind_type = opt.value
  form.value.ref_id = 0
  await ensureRefLists()
}

function onRemindStatusChange(e: { detail: { value: string } }) {
  const opt = REMIND_STATUS_OPTIONS[Number(e.detail.value)]
  if (opt) form.value.remind_status = opt.value
}

function onRefChange(e: { detail: { value: string } }) {
  const index = Number(e.detail.value)
  if (index === 0) {
    form.value.ref_id = 0
    return
  }
  form.value.ref_id = refOptions.value[index - 1]?.id || 0
}

type PickerChangeEvent = { detail: { value: string } }

function onDateChange(field: 'date' | 'inject_date' | 'next_date' | 'start_date' | 'end_date' | 'measured_date' | 'remind_date', e: PickerChangeEvent) {
  form.value[field] = e.detail.value
}

function onTimeChange(field: 'measured_time' | 'remind_time', e: PickerChangeEvent) {
  form.value[field] = e.detail.value
}

function onRecordDateChange(e: PickerChangeEvent) {
  onDateChange('date', e)
}
function onInjectDateChange(e: PickerChangeEvent) {
  onDateChange('inject_date', e)
}
function onNextDateChange(e: PickerChangeEvent) {
  onDateChange('next_date', e)
}
function onMeasuredDateChange(e: PickerChangeEvent) {
  onDateChange('measured_date', e)
}
function onMeasuredTimeChange(e: PickerChangeEvent) {
  onTimeChange('measured_time', e)
}
function onStartDateChange(e: PickerChangeEvent) {
  onDateChange('start_date', e)
}
function onEndDateChange(e: PickerChangeEvent) {
  onDateChange('end_date', e)
}
function onRemindDateChange(e: PickerChangeEvent) {
  onDateChange('remind_date', e)
}
function onRemindTimeChange(e: PickerChangeEvent) {
  onTimeChange('remind_time', e)
}

async function submitSheet() {
  if (saving.value || !petId.value) return
  saving.value = true
  try {
    if (tab.value === 'record') await submitRecord()
    else if (tab.value === 'vaccine') await submitVaccine()
    else if (tab.value === 'weight') await submitWeight()
    else if (tab.value === 'med') await submitMed()
    else await submitRemind()
    sheetOpen.value = false
    uni.showToast({ title: '已保存', icon: 'success' })
    await loadTab(tab.value)
  } catch {
    // request 已 toast
  } finally {
    saving.value = false
  }
}

async function submitRecord() {
  if (!form.value.title.trim()) {
    uni.showToast({ title: '请填写标题', icon: 'none' })
    throw new Error('invalid')
  }
  if (!form.value.date) {
    uni.showToast({ title: '请选择日期', icon: 'none' })
    throw new Error('invalid')
  }
  await addPetHealthRecord(petId.value, {
    type: form.value.type,
    title: form.value.title.trim(),
    content: form.value.content.trim() || undefined,
    date: form.value.date
  })
}

async function submitVaccine() {
  if (!form.value.vaccine_name.trim()) {
    uni.showToast({ title: '请填写疫苗名称', icon: 'none' })
    throw new Error('invalid')
  }
  if (form.value.vaccine_status === 1 && !form.value.inject_date) {
    uni.showToast({ title: '已接种需填写接种日期', icon: 'none' })
    throw new Error('invalid')
  }
  const payload = {
    vaccine_name: form.value.vaccine_name.trim(),
    inject_date: form.value.inject_date || undefined,
    next_date: form.value.next_date || undefined,
    hospital: form.value.hospital.trim() || undefined,
    batch_no: form.value.batch_no.trim() || undefined,
    status: form.value.vaccine_status
  }
  if (editingId.value) {
    await updatePetVaccine(petId.value, editingId.value, payload)
  } else {
    await addPetVaccine(petId.value, payload)
  }
}

async function submitWeight() {
  const weight = Number(form.value.weight)
  if (!weight || weight <= 0) {
    uni.showToast({ title: '请填写体重', icon: 'none' })
    throw new Error('invalid')
  }
  if (!form.value.measured_date) {
    uni.showToast({ title: '请选择测量时间', icon: 'none' })
    throw new Error('invalid')
  }
  await addPetWeightLog(petId.value, {
    weight,
    measured_at: joinDateTime(form.value.measured_date, form.value.measured_time),
    source: form.value.source
  })
  await petStore.fetchList(true)
}

async function submitMed() {
  if (!form.value.drug_name.trim()) {
    uni.showToast({ title: '请填写药品名称', icon: 'none' })
    throw new Error('invalid')
  }
  if (form.value.start_date && form.value.end_date && form.value.end_date < form.value.start_date) {
    uni.showToast({ title: '结束日期不能早于开始日期', icon: 'none' })
    throw new Error('invalid')
  }
  const payload = {
    drug_name: form.value.drug_name.trim(),
    dosage: form.value.dosage.trim() || undefined,
    frequency: form.value.frequency.trim() || undefined,
    start_date: form.value.start_date || undefined,
    end_date: form.value.end_date || null,
    status: form.value.med_status
  }
  if (editingId.value) {
    await updatePetMedication(petId.value, editingId.value, payload)
  } else {
    await addPetMedication(petId.value, payload)
  }
}

async function submitRemind() {
  if (!form.value.remind_date) {
    uni.showToast({ title: '请选择提醒时间', icon: 'none' })
    throw new Error('invalid')
  }
  const payload = {
    remind_type: form.value.remind_type,
    remind_at: joinDateTime(form.value.remind_date, form.value.remind_time),
    status: form.value.remind_status,
    ref_id:
      form.value.remind_type === 'deworm' || !form.value.ref_id ? undefined : form.value.ref_id
  }
  if (editingId.value) {
    await updatePetReminder(petId.value, editingId.value, payload)
  } else {
    await addPetReminder(petId.value, payload)
  }
}

async function removeVaccine(item: PetVaccine) {
  if (!(await confirmDelete(`删除疫苗「${item.vaccine_name}」？`))) return
  await deletePetVaccine(petId.value, item.id)
  await loadTab('vaccine')
}

async function removeMed(item: PetMedication) {
  if (!(await confirmDelete(`删除用药「${item.drug_name}」？`))) return
  await deletePetMedication(petId.value, item.id)
  await loadTab('med')
}

async function removeRemind(item: PetReminder) {
  if (!(await confirmDelete('删除这条提醒？'))) return
  await deletePetReminder(petId.value, item.id)
  await loadTab('remind')
}

function vaccineStatusColor(status: number) {
  if (status === 1) return '#4CAF50'
  if (status === 2) return '#EF5350'
  return '#FFA726'
}

function medStatusColor(status: number) {
  return status === 1 ? '#4CAF50' : '#999999'
}

function remindStatusColor(status: number) {
  if (status === 2) return '#4CAF50'
  if (status === 3) return '#999999'
  if (status === 1) return '#42A5F5'
  return '#FFA726'
}
</script>

<template>
  <view class="page health">
    <view class="tabs">
      <text
        v-for="item in TABS"
        :key="item.key"
        class="tabs__item"
        :class="{ active: tab === item.key }"
        @tap="switchTab(item.key)"
      >
        {{ item.label }}
      </text>
    </view>

    <view v-if="tab === 'remind'" class="filters">
      <text
        class="filters__item"
        :class="{ active: remindFilter === -1 }"
        @tap="setRemindFilter(-1)"
      >全部</text>
      <text
        v-for="item in REMIND_STATUS_OPTIONS"
        :key="item.value"
        class="filters__item"
        :class="{ active: remindFilter === item.value }"
        @tap="setRemindFilter(item.value)"
      >
        {{ item.label }}
      </text>
    </view>

    <view v-if="tab === 'record'" class="tip">疫苗请在「疫苗」页维护，这里只记体检和疾病。</view>

    <view v-if="tab === 'record'">
      <view v-for="item in records" :key="item.id" class="card">
        <view class="card__head">
          <text class="tag" :class="item.type">{{ HEALTH_TYPE_LABEL[item.type] || item.type }}</text>
          <text class="card__date">{{ item.date }}</text>
        </view>
        <text class="card__title">{{ item.title }}</text>
        <text v-if="item.content" class="card__desc">{{ item.content }}</text>
      </view>
    </view>

    <view v-else-if="tab === 'vaccine'">
      <view v-for="item in vaccines" :key="item.id" class="card">
        <view class="card__head">
          <text class="card__title">{{ item.vaccine_name }}</text>
          <text class="status" :style="{ color: vaccineStatusColor(item.status) }">
            {{ VACCINE_RECORD_LABEL[item.status] }}
          </text>
        </view>
        <text class="card__desc">
          接种 {{ item.inject_date || '未填' }}
          <template v-if="item.next_date"> · 下次 {{ item.next_date }}</template>
        </text>
        <text v-if="item.hospital || item.batch_no" class="card__desc">
          {{ item.hospital || '医院未填' }}
          <template v-if="item.batch_no"> · 批次 {{ item.batch_no }}</template>
        </text>
        <view class="card__ops">
          <text @tap="openEditVaccine(item)">编辑</text>
          <text class="danger" @tap="removeVaccine(item)">删除</text>
        </view>
      </view>
    </view>

    <view v-else-if="tab === 'weight'">
      <view v-for="item in weights" :key="item.id" class="card">
        <view class="card__head">
          <text class="card__title">{{ item.weight }} kg</text>
          <text class="card__date">{{ WEIGHT_SOURCE_LABEL[item.source] }}</text>
        </view>
        <text class="card__desc">{{ formatDateTime(item.measured_at) }}</text>
      </view>
    </view>

    <view v-else-if="tab === 'med'">
      <view v-for="item in medications" :key="item.id" class="card">
        <view class="card__head">
          <text class="card__title">{{ item.drug_name }}</text>
          <text class="status" :style="{ color: medStatusColor(item.status) }">
            {{ MEDICATION_STATUS_LABEL[item.status] }}
          </text>
        </view>
        <text class="card__desc">
          {{ item.dosage || '剂量未填' }} · {{ item.frequency || '频次未填' }}
        </text>
        <text class="card__desc">
          {{ item.start_date || '开始未填' }}
          <template v-if="item.end_date"> 至 {{ item.end_date }}</template>
        </text>
        <view class="card__ops">
          <text @tap="openEditMed(item)">编辑</text>
          <text class="danger" @tap="removeMed(item)">删除</text>
        </view>
      </view>
    </view>

    <view v-else>
      <view v-for="item in reminders" :key="item.id" class="card">
        <view class="card__head">
          <text class="card__title">{{ REMIND_TYPE_LABEL[item.remind_type] || item.remind_type }}</text>
          <text class="status" :style="{ color: remindStatusColor(item.status) }">
            {{ REMINDER_STATUS_LABEL[item.status] }}
          </text>
        </view>
        <text class="card__desc">{{ formatDateTime(item.remind_at) }}</text>
        <view class="card__ops">
          <text @tap="openEditRemind(item)">编辑</text>
          <text class="danger" @tap="removeRemind(item)">删除</text>
        </view>
      </view>
    </view>

    <view
      v-if="!loading && (
        (tab === 'record' && !records.length) ||
        (tab === 'vaccine' && !vaccines.length) ||
        (tab === 'weight' && !weights.length) ||
        (tab === 'med' && !medications.length) ||
        (tab === 'remind' && !reminders.length)
      )"
      class="empty"
    >
      {{ emptyText }}
    </view>

    <view class="fab safe-bottom" @tap="openCreate">
      <u-icon name="plus" color="#fff" size="22" />
    </view>

    <view v-if="sheetOpen" class="mask" @tap="closeSheet">
      <view class="sheet" @tap.stop>
        <text class="sheet__title">{{ sheetTitle }}</text>
        <scroll-view scroll-y class="sheet__body">
          <template v-if="tab === 'record'">
            <view class="field">
              <text class="label">类型</text>
              <picker :range="RECORD_TYPE_OPTIONS" range-key="label" @change="onRecordTypeChange">
                <view class="input">{{ HEALTH_TYPE_LABEL[form.type] }}</view>
              </picker>
            </view>
            <view class="field">
              <text class="label">标题</text>
              <input v-model="form.title" class="input" maxlength="128" placeholder="如年度体检" />
            </view>
            <view class="field">
              <text class="label">日期</text>
              <picker mode="date" :value="form.date" @change="onRecordDateChange">
                <view class="input">{{ form.date || '请选择' }}</view>
              </picker>
            </view>
            <view class="field field--col">
              <text class="label">说明</text>
              <textarea v-model="form.content" class="textarea" maxlength="500" placeholder="可选" />
            </view>
          </template>

          <template v-else-if="tab === 'vaccine'">
            <view class="field">
              <text class="label">疫苗</text>
              <input v-model="form.vaccine_name" class="input" maxlength="128" placeholder="如狂犬" />
            </view>
            <view class="field">
              <text class="label">状态</text>
              <picker :range="VACCINE_STATUS_OPTIONS" range-key="label" @change="onVaccineStatusChange">
                <view class="input">{{ VACCINE_RECORD_LABEL[form.vaccine_status] }}</view>
              </picker>
            </view>
            <view class="field">
              <text class="label">接种日</text>
              <picker mode="date" :value="form.inject_date" @change="onInjectDateChange">
                <view class="input">{{ form.inject_date || '请选择' }}</view>
              </picker>
            </view>
            <view class="field">
              <text class="label">下次</text>
              <picker mode="date" :value="form.next_date" @change="onNextDateChange">
                <view class="input">{{ form.next_date || '可选' }}</view>
              </picker>
            </view>
            <view class="field">
              <text class="label">医院</text>
              <input v-model="form.hospital" class="input" maxlength="128" placeholder="可选" />
            </view>
            <view class="field">
              <text class="label">批次</text>
              <input v-model="form.batch_no" class="input" maxlength="64" placeholder="可选" />
            </view>
          </template>

          <template v-else-if="tab === 'weight'">
            <view class="field">
              <text class="label">体重</text>
              <input v-model.number="form.weight" class="input" type="digit" placeholder="kg" />
            </view>
            <view class="field">
              <text class="label">日期</text>
              <picker mode="date" :value="form.measured_date" @change="onMeasuredDateChange">
                <view class="input">{{ form.measured_date }}</view>
              </picker>
            </view>
            <view class="field">
              <text class="label">时间</text>
              <picker mode="time" :value="form.measured_time" @change="onMeasuredTimeChange">
                <view class="input">{{ form.measured_time }}</view>
              </picker>
            </view>
            <view class="field">
              <text class="label">来源</text>
              <picker :range="WEIGHT_SOURCE_OPTIONS" range-key="label" @change="onWeightSourceChange">
                <view class="input">{{ WEIGHT_SOURCE_LABEL[form.source] }}</view>
              </picker>
            </view>
          </template>

          <template v-else-if="tab === 'med'">
            <view class="field">
              <text class="label">药品</text>
              <input v-model="form.drug_name" class="input" maxlength="128" placeholder="如肾病处方粮" />
            </view>
            <view class="field">
              <text class="label">剂量</text>
              <input v-model="form.dosage" class="input" maxlength="64" placeholder="如 50g" />
            </view>
            <view class="field">
              <text class="label">频次</text>
              <input v-model="form.frequency" class="input" maxlength="64" placeholder="如每日两次" />
            </view>
            <view class="field">
              <text class="label">开始</text>
              <picker mode="date" :value="form.start_date" @change="onStartDateChange">
                <view class="input">{{ form.start_date || '请选择' }}</view>
              </picker>
            </view>
            <view class="field">
              <text class="label">结束</text>
              <picker mode="date" :value="form.end_date" @change="onEndDateChange">
                <view class="input">{{ form.end_date || '进行中可不填' }}</view>
              </picker>
            </view>
            <view class="field">
              <text class="label">状态</text>
              <picker :range="MED_STATUS_OPTIONS" range-key="label" @change="onMedStatusChange">
                <view class="input">{{ MEDICATION_STATUS_LABEL[form.med_status] }}</view>
              </picker>
            </view>
          </template>

          <template v-else>
            <view class="field">
              <text class="label">类型</text>
              <picker :range="REMIND_TYPE_OPTIONS" range-key="label" @change="onRemindTypeChange">
                <view class="input">{{ REMIND_TYPE_LABEL[form.remind_type] }}</view>
              </picker>
            </view>
            <view v-if="form.remind_type !== 'deworm'" class="field">
              <text class="label">关联</text>
              <picker
                :range="[{ id: 0, label: '不关联' }, ...refOptions]"
                range-key="label"
                @change="onRefChange"
              >
                <view class="input">{{ selectedRefLabel }}</view>
              </picker>
            </view>
            <view class="field">
              <text class="label">日期</text>
              <picker mode="date" :value="form.remind_date" @change="onRemindDateChange">
                <view class="input">{{ form.remind_date }}</view>
              </picker>
            </view>
            <view class="field">
              <text class="label">时间</text>
              <picker mode="time" :value="form.remind_time" @change="onRemindTimeChange">
                <view class="input">{{ form.remind_time }}</view>
              </picker>
            </view>
            <view class="field">
              <text class="label">状态</text>
              <picker :range="REMIND_STATUS_OPTIONS" range-key="label" @change="onRemindStatusChange">
                <view class="input">{{ REMINDER_STATUS_LABEL[form.remind_status] }}</view>
              </picker>
            </view>
          </template>
        </scroll-view>
        <view class="sheet__actions">
          <view class="btn ghost" @tap="closeSheet">取消</view>
          <view class="btn primary" :class="{ disabled: saving }" @tap="submitSheet">保存</view>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.health {
  padding: 16rpx 32rpx 160rpx;
}

.tabs {
  display: flex;
  background: $white;
  border-radius: 40rpx;
  padding: 8rpx;
  margin-bottom: 16rpx;

  &__item {
    flex: 1;
    text-align: center;
    height: 64rpx;
    line-height: 64rpx;
    border-radius: 32rpx;
    font-size: 24rpx;
    color: $text-secondary;

    &.active {
      color: #fff;
      background: $primary;
      font-weight: 600;
    }
  }
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 16rpx;

  &__item {
    padding: 8rpx 18rpx;
    border-radius: 20rpx;
    background: $white;
    color: $text-secondary;
    font-size: 22rpx;

    &.active {
      color: #fff;
      background: $primary;
    }
  }
}

.tip {
  font-size: 22rpx;
  color: $text-placeholder;
  margin-bottom: 16rpx;
}

.card {
  background: $white;
  border-radius: $card-radius;
  padding: 24rpx;
  margin-bottom: 16rpx;

  &__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12rpx;
  }

  &__title {
    font-size: 30rpx;
    font-weight: 600;
  }

  &__date,
  &__desc {
    font-size: 24rpx;
    color: $text-secondary;
  }

  &__desc {
    display: block;
    margin-top: 8rpx;
  }

  &__ops {
    display: flex;
    justify-content: flex-end;
    gap: 28rpx;
    margin-top: 16rpx;
    font-size: 24rpx;
    color: $primary;

    .danger {
      color: $danger;
    }
  }
}

.tag {
  padding: 4rpx 12rpx;
  border-radius: 16rpx;
  font-size: 20rpx;
  color: #fff;
  background: $primary;

  &.disease {
    background: $danger;
  }
}

.status {
  font-size: 22rpx;
}

.empty {
  text-align: center;
  color: $text-placeholder;
  padding: 80rpx 0;
  font-size: 26rpx;
}

.fab {
  position: fixed;
  right: 40rpx;
  bottom: calc(40rpx + #{$safe-bottom});
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: $primary;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(76, 175, 80, 0.35);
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
  max-height: 80vh;
  background: $white;
  border-radius: 24rpx 24rpx 0 0;
  padding: 24rpx 28rpx calc(24rpx + env(safe-area-inset-bottom));

  &__title {
    display: block;
    font-size: 30rpx;
    font-weight: 600;
    margin-bottom: 8rpx;
  }

  &__body {
    max-height: 52vh;
  }

  &__actions {
    display: flex;
    gap: 16rpx;
    margin-top: 16rpx;
  }
}

.field {
  display: flex;
  align-items: center;
  padding: 22rpx 0;
  border-bottom: 1rpx solid $border-color;

  &--col {
    flex-direction: column;
    align-items: stretch;
  }
}

.label {
  width: 140rpx;
  flex-shrink: 0;
  font-size: 28rpx;
}

.input {
  flex: 1;
  text-align: right;
  font-size: 28rpx;
}

.textarea {
  margin-top: 12rpx;
  min-height: 120rpx;
  font-size: 26rpx;
}

.btn {
  flex: 1;
  height: 80rpx;
  border-radius: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  font-weight: 600;

  &.ghost {
    background: $bg-color;
    color: $text-secondary;
  }

  &.primary {
    background: $primary;
    color: #fff;
  }

  &.disabled {
    opacity: 0.6;
  }
}
</style>
