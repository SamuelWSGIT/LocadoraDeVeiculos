import { apiRequest } from '../../services/api'
import { isApiUnavailable } from '../../services/api'
import { vehicles as localVehicles } from './vehicles'
import type { Vehicle } from './vehicle.types'

export async function listVehicles() {
  try {
    const vehicles = await apiRequest<Vehicle[]>('/vehicles')
    window.localStorage.setItem('hermex.fleet.cache', JSON.stringify(vehicles))
    return vehicles
  } catch (error) {
    if (!isApiUnavailable(error)) throw error
    const cached = window.localStorage.getItem('hermex.fleet.cache')
    return cached ? JSON.parse(cached) as Vehicle[] : localVehicles
  }
}

export async function getVehicle(id: string) {
  try {
    const vehicle = await apiRequest<Vehicle>(`/vehicles/${encodeURIComponent(id)}`)
    window.localStorage.setItem('hermex.fleet.cache', JSON.stringify([vehicle, ...getCachedVehicles().filter((item) => item.id !== vehicle.id)]))
    return vehicle
  } catch (error) {
    if (!isApiUnavailable(error)) throw error
    return getCachedVehicles().find((vehicle) => vehicle.id === id) ?? localVehicles.find((vehicle) => vehicle.id === id) ?? Promise.reject(error)
  }
}

function getCachedVehicles(): Vehicle[] {
  const cached = window.localStorage.getItem('hermex.fleet.cache')
  return cached ? JSON.parse(cached) as Vehicle[] : []
}
