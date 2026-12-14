import { useState } from 'react'
import type { Place, PlanRequest, SamplingInterval } from '../types/api'
import { PlaceInput } from './PlaceInput'

const INTERVALS: SamplingInterval[] = [10, 25, 50]
const MAX_LOAD_LBS = 80_000
const MAX_DAYS_AHEAD = 14
const MAX_DAYS_MS = MAX_DAYS_AHEAD * 86_400_000

/** 'YYYY-MM-DDTHH:mm' in local time, the format <input type="datetime-local"> uses. */
function toLocalInput(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function nextHour(): Date {
  const d = new Date()
  d.setHours(d.getHours() + 1, 0, 0, 0)
  return d
}

interface Props {
  onSubmit: (payload: PlanRequest) => void
  loading: boolean
}

export function RouteForm({ onSubmit, loading }: Props) {
  const [origin, setOrigin] = useState<Place | null>(null)
  const [destination, setDestination] = useState<Place | null>(null)
  const [departure, setDeparture] = useState(() => toLocalInput(nextHour()))
  const [load, setLoad] = useState('35000')
  const [intervalMiles, setIntervalMiles] = useState<SamplingInterval>(25)
  const [error, setError] = useState<string | null>(null)

  // Picker limits, fixed when the form mounts; submit re-checks against the current time.
  const [limits] = useState(() => {
    const now = new Date()
    return { min: toLocalInput(now), max: toLocalInput(new Date(now.getTime() + MAX_DAYS_MS)) }
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const loadLbs = Number(load)
    const departureDate = new Date(departure)
    if (!origin || !destination) return setError('Pick an origin and a destination from the suggestions.')
    if (origin.lat === destination.lat && origin.lon === destination.lon)
      return setError('Origin and destination must be different.')
    if (!Number.isInteger(loadLbs) || loadLbs < 1 || loadLbs > MAX_LOAD_LBS)
      return setError(`Load must be a whole number from 1 to ${MAX_LOAD_LBS.toLocaleString()} lb.`)
    if (Number.isNaN(departureDate.getTime())) return setError('Enter a departure date and time.')
    if (departureDate.getTime() < Date.now() - 15 * 60_000) return setError('Departure cannot be in the past.')
    if (departureDate.getTime() > Date.now() + MAX_DAYS_MS) return setError(`Departure must be within ${MAX_DAYS_AHEAD} days.`)

    setError(null)
    onSubmit({
      origin,
      destination,
      departure: departureDate.toISOString(),
      load_lbs: loadLbs,
      interval_miles: intervalMiles,
    })
  }

  const swap = () => {
    setOrigin(destination)
    setDestination(origin)
  }

  return (
    <form className="panel-section route-form" onSubmit={submit} noValidate>
      <h2>Plan a trip</h2>
      <PlaceInput label="Origin" value={origin} onChange={setOrigin} placeholder="City or address" />
      <div className="destination">
        <PlaceInput label="Destination" value={destination} onChange={setDestination} placeholder="City or address" />
        <button type="button" className="swap" onClick={swap} aria-label="Swap origin and destination" title="Swap">
          ⇅
        </button>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="departure">Departure</label>
          <input
            id="departure"
            type="datetime-local"
            value={departure}
            min={limits.min}
            max={limits.max}
            onChange={(e) => setDeparture(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="load">Load (lb)</label>
          <input
            id="load"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_LOAD_LBS}
            step={1000}
            value={load}
            onChange={(e) => setLoad(e.target.value)}
          />
        </div>
      </div>

      <fieldset className="field">
        <legend>Weather sample every</legend>
        <div className="segmented">
          {INTERVALS.map((mi) => (
            <label key={mi} className={intervalMiles === mi ? 'selected' : undefined}>
              <input
                type="radio"
                name="interval"
                value={mi}
                checked={intervalMiles === mi}
                onChange={() => setIntervalMiles(mi)}
              />
              {mi} mi
            </label>
          ))}
        </div>
      </fieldset>

      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="primary" disabled={loading}>
        {loading ? 'Planning…' : 'Find routes'}
      </button>
    </form>
  )
}
