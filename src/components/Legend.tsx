import { RISK_COLORS, RISK_LABELS, RISK_LEVELS } from '../lib/risk'

export function Legend() {
  return (
    <ul className="legend">
      {RISK_LEVELS.map((level) => (
        <li key={level}>
          <span className="swatch" style={{ background: RISK_COLORS[level] }} />
          {RISK_LABELS[level]}
        </li>
      ))}
    </ul>
  )
}
