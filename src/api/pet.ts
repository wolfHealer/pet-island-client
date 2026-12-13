import { request } from './request'
import type {
  HealthRecord,
  HealthRecordCreate,
  PageQuery,
  PageResult,
  Pet,
  PetCreateResult,
  PetListItem,
  PetPayload,
  MyPetsResult
} from '@/types'
import type { PartyPetCardListResult, PetCardLikeResult } from '@/types/pet-card'
import type {
  ListItems,
  PetMedication,
  PetMedicationPayload,
  PetReminder,
  PetReminderPayload,
  PetVaccine,
  PetVaccinePayload,
  PetWeightLog,
  PetWeightLogPayload,
  ReminderStatus
} from '@/types/health'

/** GET /pets?page&size */
export function getPets(params?: PageQuery) {
  return request<PageResult<PetListItem>>({
    url: '/pets',
    method: 'GET',
    data: {
      page: params?.page ?? 1,
      size: params?.size ?? 20
    }
  })
}

/** GET /pets/mine —— 完整名片字段（性格、介绍、默认出战等） */
export function getMyPets() {
  return request<MyPetsResult>({
    url: '/pets/mine',
    method: 'GET'
  })
}

/** GET /pets/{id} */
export function getPetDetail(id: number) {
  return request<Pet>({
    url: `/pets/${id}`,
    method: 'GET'
  })
}

/** POST /pets */
export function createPet(data: PetPayload & { name: string }) {
  return request<PetCreateResult>({
    url: '/pets',
    method: 'POST',
    data
  })
}

/** PUT /pets/{id} */
export function updatePet(id: number, data: PetPayload) {
  return request<Pet>({
    url: `/pets/${id}`,
    method: 'PUT',
    data
  })
}

/** DELETE /pets/{id} */
export function deletePet(id: number) {
  return request<null>({
    url: `/pets/${id}`,
    method: 'DELETE'
  })
}

/** GET /pets/{id}/health-records —— 仅疾病/体检 */
export function getPetHealthRecords(id: number) {
  return request<HealthRecord[]>({
    url: `/pets/${id}/health-records`,
    method: 'GET'
  })
}

/** POST /pets/{id}/health-records —— type 仅 disease / check */
export function addPetHealthRecord(id: number, data: HealthRecordCreate) {
  return request<{ id: number }>({
    url: `/pets/${id}/health-records`,
    method: 'POST',
    data
  })
}

export function getPetVaccines(petId: number) {
  return request<ListItems<PetVaccine>>({
    url: `/pets/${petId}/vaccines`,
    method: 'GET'
  })
}

export function addPetVaccine(petId: number, data: PetVaccinePayload) {
  return request<PetVaccine>({
    url: `/pets/${petId}/vaccines`,
    method: 'POST',
    data
  })
}

export function updatePetVaccine(petId: number, vaccineId: number, data: Partial<PetVaccinePayload>) {
  return request<PetVaccine>({
    url: `/pets/${petId}/vaccines/${vaccineId}`,
    method: 'PUT',
    data
  })
}

export function deletePetVaccine(petId: number, vaccineId: number) {
  return request<null>({
    url: `/pets/${petId}/vaccines/${vaccineId}`,
    method: 'DELETE'
  })
}

export function getPetWeightLogs(petId: number) {
  return request<ListItems<PetWeightLog>>({
    url: `/pets/${petId}/weight-logs`,
    method: 'GET'
  })
}

export function addPetWeightLog(petId: number, data: PetWeightLogPayload) {
  return request<PetWeightLog>({
    url: `/pets/${petId}/weight-logs`,
    method: 'POST',
    data
  })
}

export function getPetMedications(petId: number) {
  return request<ListItems<PetMedication>>({
    url: `/pets/${petId}/medications`,
    method: 'GET'
  })
}

export function addPetMedication(petId: number, data: PetMedicationPayload) {
  return request<PetMedication>({
    url: `/pets/${petId}/medications`,
    method: 'POST',
    data
  })
}

export function updatePetMedication(
  petId: number,
  medicationId: number,
  data: Partial<PetMedicationPayload>
) {
  return request<PetMedication>({
    url: `/pets/${petId}/medications/${medicationId}`,
    method: 'PUT',
    data
  })
}

export function deletePetMedication(petId: number, medicationId: number) {
  return request<null>({
    url: `/pets/${petId}/medications/${medicationId}`,
    method: 'DELETE'
  })
}

export function getPetReminders(petId: number, status?: ReminderStatus) {
  return request<ListItems<PetReminder>>({
    url: `/pets/${petId}/reminders`,
    method: 'GET',
    data: status == null ? undefined : { status }
  })
}

export function addPetReminder(petId: number, data: PetReminderPayload) {
  return request<PetReminder>({
    url: `/pets/${petId}/reminders`,
    method: 'POST',
    data
  })
}

export function updatePetReminder(petId: number, reminderId: number, data: Partial<PetReminderPayload>) {
  return request<PetReminder>({
    url: `/pets/${petId}/reminders/${reminderId}`,
    method: 'PUT',
    data
  })
}

export function deletePetReminder(petId: number, reminderId: number) {
  return request<null>({
    url: `/pets/${petId}/reminders/${reminderId}`,
    method: 'DELETE'
  })
}

/** GET /parties/{party_id}/pet-cards */
export function getPartyPetCards(partyId: number) {
  return request<PartyPetCardListResult>({
    url: `/parties/${partyId}/pet-cards`,
    method: 'GET'
  })
}

/** POST /parties/{party_id}/pet-cards/{pet_id}/like */
export function likePartyPetCard(partyId: number, petId: number, emoji = '❤️') {
  return request<PetCardLikeResult>({
    url: `/parties/${partyId}/pet-cards/${petId}/like`,
    method: 'POST',
    data: { emoji }
  })
}

/** DELETE /parties/{party_id}/pet-cards/{pet_id}/like */
export function unlikePartyPetCard(partyId: number, petId: number) {
  return request<PetCardLikeResult>({
    url: `/parties/${partyId}/pet-cards/${petId}/like`,
    method: 'DELETE'
  })
}
