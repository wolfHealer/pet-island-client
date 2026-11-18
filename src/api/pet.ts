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

/** GET /pets/{id}/health-records */
export function getPetHealthRecords(id: number) {
  return request<HealthRecord[]>({
    url: `/pets/${id}/health-records`,
    method: 'GET'
  })
}

/** POST /pets/{id}/health-records */
export function addPetHealthRecord(id: number, data: HealthRecordCreate) {
  return request<{ id: number }>({
    url: `/pets/${id}/health-records`,
    method: 'POST',
    data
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
