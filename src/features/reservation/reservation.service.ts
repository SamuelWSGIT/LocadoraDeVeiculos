import { apiRequest, isApiUnavailable } from '../../services/api'
import { vehicles as localVehicles } from '../fleet/vehicles'
import type { ProtectionId, ProtectionOption, ReservationDraft, ReservationRecord } from './reservation.types'

export const protectionOptions: ProtectionOption[] = [
  { id: 'basic', name: 'Básica', description: 'Proteção contra furto|Proteção contra incêndio|Perda total do veículo', pricePerDay: 45 },
  { id: 'standard', name: 'Padrão', description: 'Proteção contra furto|Proteção contra incêndio|Perda total do veículo|Danos ao veículo por colisões ou eventos adversos|Redução da coparticipação', pricePerDay: 80 },
  { id: 'advanced', name: 'Avançada', description: 'Proteção contra roubo|Proteção contra furto|Proteção contra incêndio|Perda total do veículo|Danos ao veículo por colisões ou eventos adversos|Danos a vidros e pneus|Proteção contra terceiros|Isenção total da coparticipação', pricePerDay: 120 },
]

const noProtection: ProtectionOption = { id: 'none', name: 'Sem proteção', description: '', pricePerDay: 0 }
type ReservationRequest = Pick<ReservationDraft, 'vehicleId' | 'pickupLocation' | 'returnLocation' | 'pickupDate' | 'returnDate' | 'protection'> & {
  pickupTime?: string
  returnTime?: string
}
const localReservationsKey = 'hermex.reservations.local'
const reservationCacheKey = (id: string) => `hermex.reservation.cache.${id}`

/** Calcula as diárias usando as datas informadas, sempre com no mínimo uma diária. */
export function calculateRentalDays(pickupDate: string, returnDate: string) {
  const pickup = new Date(`${pickupDate}T00:00:00`).getTime()
  const returned = new Date(`${returnDate}T00:00:00`).getTime()
  if (!Number.isFinite(pickup) || !Number.isFinite(returned) || returned <= pickup) return 1
  return Math.max(1, Math.ceil((returned - pickup) / 86_400_000))
}

export function getProtection(protectionId: ProtectionId) {
  return protectionOptions.find((option) => option.id === protectionId) ?? noProtection
}

export function calculateReservationTotal(draft: Pick<ReservationDraft, 'vehicleId' | 'days' | 'protection'>) {
  const protection = getProtection(draft.protection)
  return (protection.pricePerDay) * Math.max(1, draft.days)
}

export function createReservation(draft: ReservationDraft) {
  const request = toReservationRequest(draft)
  return apiRequest<ReservationRecord>('/reservations', { method: 'POST', body: JSON.stringify(request satisfies ReservationRequest) })
    .then(cacheReservation)
    .catch((error: unknown) => {
      if (!isApiUnavailable(error)) throw error
      const vehicle = getLocalVehicle(draft.vehicleId)
      const record: ReservationRecord = {
        ...draft, id: `local-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`,
        protectionPricePerDay: getProtection(draft.protection).pricePerDay,
        vehiclePricePerDay: vehicle?.pricePerDay ?? 0,
        total: ((vehicle?.pricePerDay ?? 0) + getProtection(draft.protection).pricePerDay) * draft.days,
        status: 'pending',
      }
      return cacheReservation(record)
    })
}

export function updateReservation(id: string, draft: ReservationDraft) {
  const request = toReservationRequest(draft)
  if (id.startsWith('local-')) return Promise.resolve(cacheReservation(makeLocalRecord(id, draft, 'pending')))
  return apiRequest<ReservationRecord>(`/reservations/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(request satisfies ReservationRequest) })
    .then(cacheReservation)
    .catch((error: unknown) => {
      if (!isApiUnavailable(error)) throw error
      return cacheReservation(makeLocalRecord(id, draft, 'pending'))
    })
}

function toReservationRequest(draft: ReservationDraft): ReservationRequest {
  return {
    vehicleId: draft.vehicleId,
    pickupLocation: draft.pickupLocation.trim(),
    returnLocation: draft.returnLocation.trim(),
    pickupDate: draft.pickupDate,
    returnDate: draft.returnDate,
    ...(draft.pickupTime?.trim() ? { pickupTime: draft.pickupTime.trim() } : {}),
    ...(draft.returnTime?.trim() ? { returnTime: draft.returnTime.trim() } : {}),
    protection: draft.protection,
  }
}

export function getReservation(id: string) {
  const cached = getCachedReservation(id)
  if (id.startsWith('local-') && cached) return Promise.resolve(cached)
  return apiRequest<ReservationRecord>(`/reservations/${encodeURIComponent(id)}`).then(cacheReservation).catch((error: unknown) => {
    if (!isApiUnavailable(error)) throw error
    if (cached) return cached
    throw error
  })
}

export function cancelReservation(id: string) {
  if (id.startsWith('local-')) {
    const cached = getCachedReservation(id)
    if (cached) cacheReservation({ ...cached, status: 'cancelled' })
    return Promise.resolve()
  }
  return apiRequest<void>(`/reservations/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch((error: unknown) => {
    if (!isApiUnavailable(error)) throw error
    const cached = getCachedReservation(id)
    if (!cached) throw error
    cacheReservation({ ...cached, status: 'cancelled' })
  })
}

function makeLocalRecord(id: string, draft: ReservationDraft, status: ReservationRecord['status']): ReservationRecord {
  const vehicle = getLocalVehicle(draft.vehicleId)
  const protectionPricePerDay = getProtection(draft.protection).pricePerDay
  const vehiclePricePerDay = vehicle?.pricePerDay ?? 0
  return { ...draft, id, protectionPricePerDay, vehiclePricePerDay, total: (vehiclePricePerDay + protectionPricePerDay) * draft.days, status }
}

function getLocalVehicle(id: string) {
  const cached = window.localStorage.getItem('hermex.fleet.cache')
  const fleet = cached ? JSON.parse(cached) as typeof localVehicles : localVehicles
  return fleet.find((vehicle) => vehicle.id === id)
}

function getCachedReservation(id: string) {
  const stored = window.localStorage.getItem(reservationCacheKey(id))
  return stored ? JSON.parse(stored) as ReservationRecord : null
}

function cacheReservation(record: ReservationRecord) {
  window.localStorage.setItem(reservationCacheKey(record.id), JSON.stringify(record))
  if (record.id.startsWith('local-')) {
    const stored = window.localStorage.getItem(localReservationsKey)
    const records = stored ? JSON.parse(stored) as ReservationRecord[] : []
    window.localStorage.setItem(localReservationsKey, JSON.stringify([record, ...records.filter((item) => item.id !== record.id)]))
  }
  return record
}

export { formatCurrency } from '../../utils/formatCurrency'
