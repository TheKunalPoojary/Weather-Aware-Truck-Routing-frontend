import { useEffect, useState } from 'react'
import { formatEta } from '../lib/risk'
import { useUiStore } from '../store/ui'

export const MAX_FORECAST_HOUR = 48
const PLAY_STEP_MS = 350
const HOUR_MS = 3_600_000

interface Props {
  departure: string | undefined
  status: 'idle' | 'loading' | 'ready' | 'error'
  error?: string
}

export function HeatmapSlider({ departure, status, error }: Props) {
  const hour = useUiStore((s) => s.forecastHour)
  const setHour = useUiStore((s) => s.setForecastHour)
  const showHeatmap = useUiStore((s) => s.showHeatmap)
  const toggleHeatmap = useUiStore((s) => s.toggleHeatmap)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      const next = useUiStore.getState().forecastHour + 1
      if (next > MAX_FORECAST_HOUR) {
        setPlaying(false)
      } else {
        setHour(next)
      }
    }, PLAY_STEP_MS)
    return () => window.clearInterval(timer)
  }, [playing, setHour])

  const disabled = !departure
  const togglePlay = () => {
    if (!playing && hour >= MAX_FORECAST_HOUR) setHour(0)
    setPlaying((p) => !p)
  }

  const time = departure ? formatEta(new Date(Date.parse(departure) + hour * HOUR_MS).toISOString()) : null

  return (
    <div className="slider">
      <div className="slider-head">
        <button
          type="button"
          className="play"
          onClick={togglePlay}
          disabled={disabled}
          aria-label={playing ? 'Pause forecast animation' : 'Play forecast animation'}
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <label htmlFor="forecast-hour">
          Forecast <strong>+{hour}h</strong>
          {time && <span className="muted"> · {time}</span>}
        </label>
        <label className="toggle">
          <input type="checkbox" checked={showHeatmap} onChange={toggleHeatmap} /> Heatmap
        </label>
      </div>
      <input
        id="forecast-hour"
        type="range"
        min={0}
        max={MAX_FORECAST_HOUR}
        step={1}
        value={hour}
        disabled={disabled}
        onChange={(e) => {
          setPlaying(false)
          setHour(Number(e.target.value))
        }}
      />
      {status === 'loading' && <span className="muted small-inline">Loading corridor forecast…</span>}
      {status === 'error' && <span className="field-error">{error ?? 'Heatmap unavailable'}</span>}
      {status === 'idle' && <span className="muted small-inline">Plan a trip to see the weather along it.</span>}
    </div>
  )
}
