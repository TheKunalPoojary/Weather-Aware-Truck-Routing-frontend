import { HeatmapSlider } from './components/HeatmapSlider'
import { Legend } from './components/Legend'
import { MapErrorBoundary } from './components/MapErrorBoundary'
import { MapView } from './components/MapView'
import { RouteCards } from './components/RouteCards'
import { RouteForm } from './components/RouteForm'
import { useHeatmap } from './hooks/useHeatmap'
import { usePlan } from './hooks/usePlan'

export default function App() {
  const plan = usePlan()
  const heatmap = useHeatmap(plan.data?.plan_id)
  const heatmapStatus = !plan.data
    ? 'idle'
    : heatmap.isError
      ? 'error'
      : heatmap.isPending
        ? 'loading'
        : 'ready'

  return (
    <div className="layout">
      <aside className="panel">
        <header className="panel-header">
          <h1>Weather-Aware Truck Routing</h1>
        </header>
        <RouteForm onSubmit={plan.mutate} loading={plan.isPending} />
        {plan.isError && (
          <div className="panel-section">
            <p className="form-error" role="alert">
              {plan.error.message}
            </p>
          </div>
        )}
        <RouteCards plan={plan.data} />
      </aside>
      <main className="map-area">
        <MapErrorBoundary>
          <MapView plan={plan.data} heatmap={heatmap.data} />
        </MapErrorBoundary>
        {plan.isPending && (
          <div className="map-loading" role="status">
            Fetching routes and weather…
          </div>
        )}
        <footer className="map-footer">
          <HeatmapSlider
            departure={plan.data?.departure}
            status={heatmapStatus}
            error={heatmap.error?.message}
          />
          <Legend />
        </footer>
      </main>
    </div>
  )
}
