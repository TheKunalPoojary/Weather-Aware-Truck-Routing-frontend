import type { GeocodeResult } from '../types/api'

const SEARCH_URL = 'https://geocoding-api.open-meteo.com/v1/search'

interface Place {
  name: string
  admin1?: string
  country_code?: string
  latitude: number
  longitude: number
}

/** City-level search, for when Photon cannot be reached either. */
export async function openMeteoSearch(q: string, signal?: AbortSignal): Promise<GeocodeResult[]> {
  const response = await fetch(`${SEARCH_URL}?name=${encodeURIComponent(q.trim())}&count=6&language=en`, { signal })
  if (!response.ok) throw new Error('Place search is unavailable. Please try again shortly.')
  const { results = [] } = (await response.json()) as { results?: Place[] }
  return results.map((p) => ({
    label: [...new Set([p.name, p.admin1, p.country_code].filter(Boolean))].join(', '),
    lat: p.latitude,
    lon: p.longitude,
  }))
}
