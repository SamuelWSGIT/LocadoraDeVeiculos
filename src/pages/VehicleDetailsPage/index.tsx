import { Link, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Breadcrumbs } from '../../components/navigation/Breadcrumbs'
import { VehicleDetailsSection } from '../../features/fleet/components/VehicleDetailsSection'
import type { Vehicle } from '../../features/fleet/vehicle.types'
import { getVehicle } from '../../features/fleet/vehicle.service'
import styles from './index.module.css'

/** Página de detalhes do veículo selecionado no catálogo. */
export function VehicleDetailsPage() {
  const { vehicleId } = useParams()
  const [vehicle, setVehicle] = useState<Vehicle | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { if (vehicleId) getVehicle(vehicleId).then(setVehicle).catch((reason: Error) => setError(reason.message)) }, [vehicleId])

  if (!vehicle && !error) return <div className="container" aria-live="polite">Carregando ve?culo?</div>
  if (!vehicle) {
    return (
      <div className={styles.notFound}>
        <p className="eyebrow">Veículo não encontrado</p>
        <h1>Não encontramos esse carro.</h1>
        <Link to="/">Voltar para a página inicial</Link>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <Breadcrumbs items={[{ label: 'Detalhes' }]} />
        <VehicleDetailsSection key={vehicle.id} vehicle={vehicle} />
      </div>
    </div>
  )
}
