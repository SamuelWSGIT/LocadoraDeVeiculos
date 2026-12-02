import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Breadcrumbs } from '../../components/navigation/Breadcrumbs'
import { ReservationConfirmationSection } from '../../features/reservation/components/ReservationConfirmationSection'
import { getReservation } from '../../features/reservation'
import type { ReservationRecord } from '../../features/reservation/reservation.types'
import styles from './index.module.css'

export function ConfirmationPage() {
  const [searchParams] = useSearchParams()
  const reservationId = searchParams.get('reservation')
  const [reservation, setReservation] = useState<ReservationRecord | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { if (reservationId) getReservation(reservationId).then(setReservation).catch((reason: Error) => setError(reason.message)) }, [reservationId])
  return (
    <div className={styles.page}>
      <div className="container">
        <Breadcrumbs items={[...(reservation ? [{ label: 'Detalhes', to: `/veiculo/${reservation.vehicleId}` }] : []), { label: 'Reserva' }]} />
        {error ? <p role="alert">{error}</p> : reservationId && !reservation ? <p aria-live="polite">Carregando reserva?</p> : <ReservationConfirmationSection key={reservationId} reservation={reservation} />}
      </div>
    </div>
  )
}
