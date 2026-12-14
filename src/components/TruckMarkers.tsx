import { Marker } from 'react-map-gl/maplibre'
import { truckPositionAt } from '../lib/geo'
import { useUiStore } from '../store/ui'
import type { PlanResponse } from '../types/api'

const HOUR_MS = 3_600_000

/** Where each truck would be at the slider's forecast hour. */
export function TruckMarkers({ plan }: { plan: PlanResponse }) {
  const hour = useUiStore((s) => s.forecastHour)
  const selected = useUiStore((s) => s.selectedRouteId)
  const time = Date.parse(plan.departure) + hour * HOUR_MS

  return plan.routes.map((route) => {
    const truck = truckPositionAt(route, time)
    if (!truck) return null
    const [lon, lat] = truck.position
    return (
      <Marker key={route.id} longitude={lon} latitude={lat} anchor="center" style={{ pointerEvents: 'none' }}>
        <div
          className={`truck${route.id === selected ? ' selected' : ''}`}
          title={`Route ${route.id} truck at +${hour}h${truck.arrived ? ' (arrived)' : ''}`}
        >
          {route.id}
        </div>
      </Marker>
    )
  })
}
