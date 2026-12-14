import type { RiskLevel } from '../types/api'

export const RISK_LEVELS: readonly RiskLevel[] = [0, 1, 2, 3, 4]

export const RISK_LABELS: Record<RiskLevel, string> = {
  0: 'Low',
  1: 'Moderate',
  2: 'High',
  3: 'Severe',
  4: 'No Travel',
}

export const RISK_COLORS: Record<RiskLevel, string> = {
  0: '#2e9d5b',
  1: '#e6b800',
  2: '#f07c1a',
  3: '#d7263d',
  4: '#5b1a8b',
}

export function formatDuration(seconds: number): string {
  const totalMinutes = Math.round(seconds / 60)
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return h > 0 ? `${h}h ${m.toString().padStart(2, '0')}m` : `${m}m`
}

const ETA_FORMAT = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
})

/** Arrival time in the viewer's local time zone, e.g. "Mon 3:14 PM CST". */
export function formatEta(iso: string): string {
  return ETA_FORMAT.format(new Date(iso))
}
