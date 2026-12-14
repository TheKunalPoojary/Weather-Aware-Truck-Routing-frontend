import { RISK_COLORS, RISK_LABELS, RISK_LEVELS, formatDuration } from '../lib/risk'
import { useUiStore } from '../store/ui'
import type { PlanResponse, RouteOption } from '../types/api'

function RiskBar({ route }: { route: RouteOption }) {
  const total = route.distance_miles || 1
  return (
    <div className="risk-bar" role="img" aria-label={riskBarLabel(route)}>
      {RISK_LEVELS.map((level) => {
        const miles = route.summary.miles_by_level[level] ?? 0
        if (miles <= 0) return null
        return (
          <span
            key={level}
            style={{ width: `${(miles / total) * 100}%`, background: RISK_COLORS[level] }}
            title={`${RISK_LABELS[level]}: ${miles.toFixed(1)} mi`}
          />
        )
      })}
    </div>
  )
}

function riskBarLabel(route: RouteOption): string {
  return RISK_LEVELS.filter((l) => (route.summary.miles_by_level[l] ?? 0) > 0)
    .map((l) => `${RISK_LABELS[l]} ${route.summary.miles_by_level[l].toFixed(0)} mi`)
    .join(', ')
}

function RouteCard({ route, recommended }: { route: RouteOption; recommended: boolean }) {
  const selected = useUiStore((s) => s.selectedRouteId === route.id)
  const selectRoute = useUiStore((s) => s.selectRoute)
  const hoverRoute = useUiStore((s) => s.hoverRoute)
  const { miles_by_level: miles, avg_risk, max_level } = route.summary
  const riskyMiles = (miles[3] ?? 0) + (miles[4] ?? 0)

  return (
    <li>
      <button
        type="button"
        className={`route-card${selected ? ' selected' : ''}`}
        aria-pressed={selected}
        onClick={() => selectRoute(route.id)}
        onMouseEnter={() => hoverRoute(route.id)}
        onMouseLeave={() => hoverRoute(null)}
      >
        <div className="route-card-head">
          <span className="route-id">Route {route.id}</span>
          {recommended && <span className="badge recommended">Recommended</span>}
          <span className="badge" style={{ background: RISK_COLORS[max_level] }}>
            Worst: {RISK_LABELS[max_level]}
          </span>
        </div>
        <dl className="route-stats">
          <div>
            <dt>Time</dt>
            <dd>{formatDuration(route.duration_seconds)}</dd>
          </div>
          <div>
            <dt>Distance</dt>
            <dd>{route.distance_miles.toFixed(0)} mi</dd>
          </div>
          <div>
            <dt>Avg risk</dt>
            <dd>{avg_risk.toFixed(2)}</dd>
          </div>
          <div>
            <dt>Severe+ mi</dt>
            <dd>{riskyMiles.toFixed(0)}</dd>
          </div>
        </dl>
        <RiskBar route={route} />
      </button>
    </li>
  )
}

export function RouteCards({ plan }: { plan: PlanResponse | undefined }) {
  if (!plan) {
    return (
      <section className="panel-section">
        <h2>Routes</h2>
        <p className="muted">Enter a trip to compare three routes by weather risk and time.</p>
      </section>
    )
  }

  // Best first, so the recommended route is on top.
  const ordered = [...plan.routes].sort((a, b) => a.rank - b.rank)
  return (
    <section className="panel-section">
      <h2>Routes</h2>
      <div className={`recommendation${plan.blocked ? ' blocked' : ''}`} role="status">
        <strong>{plan.blocked ? 'Caution' : `Take route ${plan.recommended_id}`}</strong>
        <p>{plan.recommendation_reason}</p>
      </div>
      <ul className="route-cards">
        {ordered.map((route) => (
          <RouteCard key={route.id} route={route} recommended={route.id === plan.recommended_id} />
        ))}
      </ul>
      <p className="muted small">
        Weather sampled every {plan.interval_miles} mi at each checkpoint's ETA ·{' '}
        {plan.load_lbs.toLocaleString()} lb load · routing by {plan.provider === 'here' ? 'HERE (truck)' : 'OSRM'}
      </p>
    </section>
  )
}
