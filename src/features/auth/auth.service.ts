import type { AuthCredentials, AuthResult } from './auth.types'
import { apiRequest, clearAccessToken, isApiUnavailable, saveAccessToken } from '../../services/api'

const SESSION_KEY = 'hermex.auth.session'

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

/**
 * Valida o acesso da interface. Em produção, esta função deve chamar a API
 * de autenticação; por enquanto ela mantém o fluxo pronto para integração.
 */
type TokenResponse = { accessToken: string; user: { name: string; email: string } }

export async function authenticate({ email, password }: AuthCredentials): Promise<AuthResult> {
  if (!isValidEmail(email)) return { success: false, message: 'Informe um e-mail válido.' }
  try {
    const result = await apiRequest<TokenResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
    saveAccessToken(result.accessToken); saveSession(result.user)
    return { success: true, message: 'Login realizado com sucesso.', user: result.user }
  } catch (error) {
    if (!isApiUnavailable(error)) return { success: false, message: error instanceof Error ? error.message : 'Não foi possível entrar.' }
    const user = { name: email.split('@')[0], email: email.toLowerCase() }
    saveSession(user)
    return { success: true, message: 'Sessão local iniciada; a senha não pôde ser validada pela API.', user }
  }
}

/** Valida e cria uma sessão de demonstração para o cadastro. */
export async function register({ name = '', email, password }: AuthCredentials): Promise<AuthResult> {
  if (name.trim().length < 2) return { success: false, message: 'Informe seu nome completo.' }
  if (!isValidEmail(email)) return { success: false, message: 'Informe um e-mail válido.' }
  if (password.length < 8) return { success: false, message: 'A senha deve ter pelo menos 8 caracteres.' }
  try {
    const result = await apiRequest<TokenResponse>('/auth/register', { method: 'POST', body: JSON.stringify({ name: name.trim(), email, password }) })
    saveAccessToken(result.accessToken); saveSession(result.user)
    return { success: true, message: 'Cadastro realizado com sucesso.', user: result.user }
  } catch (error) {
    if (!isApiUnavailable(error)) return { success: false, message: error instanceof Error ? error.message : 'Não foi possível criar o cadastro.' }
    const user = { name: name.trim(), email: email.toLowerCase() }
    saveSession(user)
    return { success: true, message: 'Cadastro salvo somente neste navegador enquanto a API estiver indisponível.', user }
  }
}

function saveSession(user: { name: string; email: string }) {
  if (typeof window !== 'undefined') window.localStorage.setItem(SESSION_KEY, JSON.stringify(user))
}

export function getSession() {
  if (typeof window === 'undefined') return null
  const session = window.localStorage.getItem(SESSION_KEY)
  return session ? (JSON.parse(session) as { name: string; email: string }) : null
}

export function clearSession() {
  clearAccessToken()
  if (typeof window !== 'undefined') window.localStorage.removeItem(SESSION_KEY)
}
