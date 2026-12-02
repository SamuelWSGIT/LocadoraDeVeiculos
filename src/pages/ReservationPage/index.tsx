import { useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { Breadcrumbs } from '../../components/navigation/Breadcrumbs'
import { ReservationForm } from '../../features/reservation/components/ReservationForm'
import { getVehicle } from '../../features/fleet/vehicle.service'
import type { Vehicle } from '../../features/fleet/vehicle.types'
import { getReservation, type ReservationDraft, type ReservationRecord } from '../../features/reservation'
import styles from './index.module.css'

export function ReservationPage() {
  const [searchParams] = useSearchParams()
  const { key, state } = useLocation()
  const reservationId = searchParams.get('reservation')
  const vehicleId = searchParams.get('vehicle')
  const [reservation, setReservation] = useState<ReservationRecord | null>(null)
  const [vehicle, setVehicle] = useState<Vehicle | undefined>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    Promise.all([reservationId ? getReservation(reservationId) : Promise.resolve(null), vehicleId ? getVehicle(vehicleId) : Promise.resolve(null)])
      .then(([record, selected]) => { if (active) { setReservation(record); setVehicle(selected ?? undefined) } })
      .catch((reason: Error) => { if (active) setError(reason.message) })
    return () => { active = false }
  }, [reservationId, vehicleId])
  return (
    <div className={styles.page}>
      <div className="container">
        <Breadcrumbs items={[...(vehicle ? [{ label: 'Detalhes', to: `/veiculo/${vehicle.id}` }] : []), { label: 'Reserva' }]} />
        <h1 className={styles.hidden}>Reserva</h1>
        {error ? <p role="alert">{error}</p> : reservationId && !reservation ? <p aria-live="polite">Carregando reserva?</p> : <ReservationForm booking={(state as { booking?: Partial<ReservationDraft> } | null)?.booking} existingReservation={reservation ?? undefined} initialVehicle={vehicle} key={key} />}
      </div>
    </div>
  )
}
