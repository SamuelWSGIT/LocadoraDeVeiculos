import { useSyncExternalStore } from 'react'
import { getApiUnavailable, subscribeApiStatus } from '../../../services/api'
import styles from './index.module.css'

export function ApiOfflineNotice() {
  const unavailable = useSyncExternalStore(subscribeApiStatus, getApiUnavailable, () => false)
  if (!unavailable) return null

  return (
    <p aria-live="polite" className={styles.notice} role="status">
      falha ao conectar a API, os dados estarão sendo salvos no localstorage.
    </p>
  )
}
