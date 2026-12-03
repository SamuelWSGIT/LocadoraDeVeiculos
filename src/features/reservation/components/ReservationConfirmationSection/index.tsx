import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getVehicle } from '../../../fleet/vehicle.service'
import type { Vehicle } from '../../../fleet/vehicle.types'
import { cancelReservation, updateReservation } from '../../reservation.service'
import type { ReservationRecord } from '../../reservation.types'
import { Icon } from '../../../../components/ui/Icon'
import { ReservationSummary } from '../ReservationSummary'
import styles from './index.module.css'

type ReservationConfirmationSectionProps = { reservation: ReservationRecord | null }

export function ReservationConfirmationSection({ reservation: initialReservation }: ReservationConfirmationSectionProps) {
  const navigate = useNavigate()
  const [reservation, setReservation] = useState(initialReservation)
  const [vehicle, setVehicle] = useState<Vehicle>()
  const [error, setError] = useState('')
  useEffect(() => { if (initialReservation) getVehicle(initialReservation.vehicleId).then(setVehicle).catch(() => undefined) }, [initialReservation])

  if (!reservation) return (
    <section aria-labelledby="confirmation-error-title" className={styles.errorState}>
      <h1 id="confirmation-error-title">Não foi possível confirmar sua reserva.</h1>
      <p>A reserva não foi localizada.</p>
      <Link to="/reservar">Voltar para a reserva</Link>
    </section>
  )

  const editPath = `/reservar?reservation=${reservation.id}&vehicle=${reservation.vehicleId}`
  const vehiclePrice = reservation.vehiclePricePerDay ?? 0
  async function removeProtection() {
    if (!reservation) return
    try { setReservation(await updateReservation(reservation.id, { ...reservation, protection: 'none' })) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível atualizar a reserva.') }
  }
  async function handleCancellation() {
    if (!reservation || !window.confirm('Deseja cancelar esta reserva?')) return
    try { await cancelReservation(reservation.id); navigate('/', { replace: true }) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível cancelar a reserva.') }
  }
  const editLink = (label: string) => <Link aria-label={`Editar ${label}`} className={styles.edit} to={editPath}><Icon name="edit" size={16} />Editar</Link>
  return (
    <section aria-labelledby="confirmation-title" className={styles.section}>
      <h1 className={styles.success} id="confirmation-title"><Icon name="check" size={34} /> {reservation.status === 'pending' ? 'Reserva salva neste dispositivo.' : 'Reserva confirmada com sucesso!'}</h1>
      {reservation.status === 'pending' && <p role="status">Esta reserva está salva somente neste navegador e ainda não foi enviada ao servidor.</p>}
      <ReservationSummary code={reservation.id} draft={reservation} pickupAction={editLink('retirada')} protectionAction={reservation.protection !== 'none' && <button className={styles.edit} onClick={removeProtection} type="button">Remover</button>} protectionPrice={reservation.protectionPricePerDay} returnAction={editLink('devolução')} total={reservation.total} vehicle={vehicle} vehicleAction={editLink('veículo')} vehiclePrice={vehiclePrice} />
      {error && <p role="alert">{error}</p>}
      <div className={styles.actions}>
        {reservation.status !== 'cancelled' && <button className={styles.cancel} onClick={handleCancellation} type="button">Cancelar reserva</button>}
        <Link className={styles.backLink} to="/"><Icon name="arrow-left" size={18} />Voltar para o início</Link>
      </div>
    </section>
  )
}
