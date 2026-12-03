const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/$/, '')
const TOKEN_KEY = 'hermex.auth.token'
const API_STATUS_KEY = 'hermex.api.unavailable'
const API_STATUS_EVENT = 'hermex:api-status'

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) { super(message); this.status = status; this.name = 'ApiError' }
}

export function isApiUnavailable(error: unknown): error is ApiError {
  return error instanceof ApiError && (error.status === 0 || error.status >= 500)
}

function setApiUnavailable(unavailable: boolean) {
  if (typeof window === 'undefined') return
  if (unavailable) window.localStorage.setItem(API_STATUS_KEY, 'true')
  else window.localStorage.removeItem(API_STATUS_KEY)
  window.dispatchEvent(new Event(API_STATUS_EVENT))
}

export function getApiUnavailable() {
  return typeof window !== 'undefined' && window.localStorage.getItem(API_STATUS_KEY) === 'true'
}

export function subscribeApiStatus(listener: () => void) {
  window.addEventListener(API_STATUS_EVENT, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(API_STATUS_EVENT, listener)
    window.removeEventListener('storage', listener)
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = typeof window !== 'undefined' ? window.sessionStorage.getItem(TOKEN_KEY) : null
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  let response: Response
  try { response = await fetch(`${API_URL}/api/v1${path}`, { ...init, headers }) }
  catch {
    setApiUnavailable(true)
    throw new ApiError('Não foi possível conectar à API. Verifique se o back-end está disponível.', 0)
  }
  setApiUnavailable(response.status >= 500)
  if (!response.ok) {
    let message = 'Ocorreu um erro ao processar sua solicitação.'
    try {
      const body = await response.json() as { message?: string; detail?: string; errors?: Record<string, string> }
      message = body.message ?? body.detail ?? message
      if (body.errors) {
        const labels: Record<string, string> = {
          vehicleId: 'veículo', pickupLocation: 'local de retirada', returnLocation: 'local de devolução',
          pickupDate: 'data de retirada', returnDate: 'data de devolução', pickupTime: 'horário de retirada',
          returnTime: 'horário de devolução', protection: 'proteção',
        }
        const details = Object.entries(body.errors).map(([field, detail]) => `${labels[field] ?? field}: ${detail}`).join('; ')
        if (details) message = `${message} ${details}`
      }
    } catch { /* resposta sem JSON */ }
    if (response.status === 401) { clearAccessToken(); window.dispatchEvent(new Event('hermex:auth-required')); message = 'Sua sessão expirou ou os dados de acesso estão incorretos. Entre novamente.' }
    throw new ApiError(message, response.status)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export function saveAccessToken(token: string) { window.sessionStorage.setItem(TOKEN_KEY, token) }
export function clearAccessToken() { window.sessionStorage.removeItem(TOKEN_KEY) }
export function hasAccessToken() { return typeof window !== 'undefined' && Boolean(window.sessionStorage.getItem(TOKEN_KEY)) }
