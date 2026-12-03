import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Vehicle } from '../../vehicle.types'
import { listVehicles } from '../../vehicle.service'
import { Icon } from '../../../../components/ui/Icon'
import { VehicleCard } from '../VehicleCard'
import styles from './index.module.css'

export function FleetSection() {
  const [searchParams] = useSearchParams()
  const [category, setCategory] = useState('')
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [error, setError] = useState('')
  useEffect(() => { listVehicles().then(setVehicles).catch((reason: Error) => setError(reason.message)) }, [])
  const fleet = vehicles
  const categories = [...new Set(fleet.map((vehicle) => vehicle.category))]
  const keyword = normalize(searchParams.get('search') ?? '')
  const filteredVehicles = fleet.filter((vehicle) => {
    const matchesCategory = !category || category === 'all' || vehicle.category === category
    const searchableText = normalize(`${vehicle.name} ${vehicle.subtitle ?? ''} ${vehicle.category} ${vehicle.transmission}`)
    return matchesCategory && (!keyword || searchableText.includes(keyword))
  })
  const sortedVehicles = filteredVehicles.toSorted((first, second) => first.pricePerDay - second.pricePerDay)

  return (
    <section className={styles.fleetSection} id="frota" aria-labelledby="fleet-title">
      <div className={styles.fleetContainer}>
        <h2 className={styles.visuallyHidden} id="fleet-title">Nossa frota de veículos</h2>
        <div className={styles.filterRow}>
          <select aria-label="Filtrar por categoria" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Selecione a categoria</option>
            <option value="all">Todos os veículos</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <Icon name="chevron-down" size={14} />
        </div>
        <div className={styles.fleetGrid}>
          {sortedVehicles.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} />)}
        </div>
        {!error && vehicles.length > 0 && sortedVehicles.length === 0 && <p role="status">Nenhum veículo encontrado para essa pesquisa.</p>}
        {error && <p role="alert">{error}</p>}
        {!error && vehicles.length === 0 && <p aria-live="polite">Carregando veículos…</p>}
      </div>
    </section>
  )
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
}
