import type { GeocodeResult } from '../types/api'

const PHOTON_URL = 'https://photon.komoot.io/api/'
const TIMEOUT_MS = 4000

interface Feature {
  properties: { name?: string; city?: string; state?: string; countrycode?: string }
  geometry: { coordinates: [number, number] }
}

/** Direct place search, with the same labels as the backend's `/api/geocode/`. */
export async function photonSearch(q: string, signal?: AbortSignal): Promise<GeocodeResult[]> {
  const response = await fetch(`${PHOTON_URL}?q=${encodeURIComponent(q.trim())}&limit=6&lang=en`, {
    // Fail fast so the next search provider gets a turn.
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]) : AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error('Place search is unavailable. Please try again shortly.')
  const { features } = (await response.json()) as { features: Feature[] }

  const results = new Map<string, GeocodeResult>()
  for (const { properties: p, geometry } of features) {
    const label = [...new Set([p.name, p.city, p.state, p.countrycode].filter(Boolean))].join(', ')
    const [lon, lat] = geometry.coordinates
    // OSM often has several objects for one place; keep the first.
    if (!results.has(label)) results.set(label, { label, lat, lon })
  }
  return [...results.values()]
}
