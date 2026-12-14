import { RISK_COLORS, RISK_LABELS, formatEta } from '../lib/risk'
import type { Checkpoint, RiskLevel } from '../types/api'

function Row({ label, value, level }: { label: string; value: string; level: RiskLevel }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{value}</td>
      <td>
        <span className="level-dot" style={{ background: RISK_COLORS[level] }} />
        {RISK_LABELS[level]}
      </td>
    </tr>
  )
}

export function CheckpointPopup({ routeId, checkpoint: cp }: { routeId: string; checkpoint: Checkpoint }) {
  return (
    <div className="checkpoint-popup">
      <header>
        <span className="level-badge" style={{ background: RISK_COLORS[cp.level] }}>
          {RISK_LABELS[cp.level]}
        </span>
        <span>
          Route {routeId} · mile {cp.mile.toFixed(0)}
        </span>
      </header>
      <p className="eta">ETA {formatEta(cp.eta)}</p>
      <table>
        <tbody>
          <Row label="Wind" value={`${cp.weather.wind_mph.toFixed(0)} mph`} level={cp.levels.wind} />
          <Row label="Rain" value={`${cp.weather.rain_in_hr.toFixed(2)} in/hr`} level={cp.levels.rain} />
          <Row label="Snow" value={`${cp.weather.snow_in_hr.toFixed(1)} in/hr`} level={cp.levels.snow} />
        </tbody>
      </table>
      <p className="reason">{cp.reason}</p>
    </div>
  )
}
