export interface ListItems<T> {
  items: T[]
}

/** 疫苗接种状态：0 计划 / 1 已接种 / 2 逾期 */
export type VaccineRecordStatus = 0 | 1 | 2

export interface PetVaccine {
  id: number
  pet_id: number
  vaccine_name: string
  inject_date?: string | null
  next_date?: string | null
  hospital?: string | null
  batch_no?: string | null
  status: VaccineRecordStatus
  created_at?: string | null
}

export interface PetVaccinePayload {
  vaccine_name: string
  inject_date?: string
  next_date?: string
  hospital?: string
  batch_no?: string
  status?: VaccineRecordStatus
}

/** 体重来源：1 主人 / 2 医院 / 3 设备 */
export type WeightLogSource = 1 | 2 | 3

export interface PetWeightLog {
  id: number
  pet_id: number
  weight: number
  measured_at: string
  source: WeightLogSource
}

export interface PetWeightLogPayload {
  weight: number
  measured_at: string
  source?: WeightLogSource
}

/** 用药状态：1 进行中 / 2 已停 */
export type MedicationStatus = 1 | 2

export interface PetMedication {
  id: number
  pet_id: number
  drug_name: string
  dosage?: string | null
  frequency?: string | null
  start_date?: string | null
  end_date?: string | null
  status: MedicationStatus
}

export interface PetMedicationPayload {
  drug_name: string
  dosage?: string
  frequency?: string
  start_date?: string
  end_date?: string | null
  status?: MedicationStatus
}

export type ReminderType = 'vaccine' | 'deworm' | 'med' | 'checkup'

/** 提醒状态：0 待提醒 / 1 已提醒 / 2 已完成 / 3 忽略 */
export type ReminderStatus = 0 | 1 | 2 | 3

export interface PetReminder {
  id: number
  pet_id: number
  remind_type: ReminderType
  ref_id?: number | null
  remind_at: string
  status: ReminderStatus
}

export interface PetReminderPayload {
  remind_type: ReminderType
  ref_id?: number | null
  remind_at: string
  status?: ReminderStatus
}
