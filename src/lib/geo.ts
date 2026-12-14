import type { Feature, FeatureCollection, LineString, Point } from 'geojson'
import type { Checkpoint, RiskLevel, RouteOption } from '../types/api'

type LonLat = [number, number]

const EARTH_RADIUS_MILES = 3958.8

export function haversineMiles([lon1, lat1]: LonLat, [lon2, lat2]: LonLat): number {
  const toRad = Math.PI / 180
  const dLat = (lat2 - lat1) * toRad
  const dLon = (lon2 - lon1) * toRad
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(Math.min(1, a)))
}

/** Running distance at each vertex, scaled so the last value equals `totalMiles`. */
export function cumulativeMiles(coords: LonLat[], totalMiles: number): number[] {
  const out = [0]
  for (let i = 1; i < coords.length; i++) out.push(out[i - 1] + haversineMiles(coords[i - 1], coords[i]))
  const length = out[out.length - 1]
  const scale = length > 0 ? totalMiles / length : 0
  return out.map((m) => m * scale)
}

/**
 * Index of the checkpoint whose stretch of road contains `mile`.
 * Each checkpoint covers half the gap to its neighbours, so this is the nearest checkpoint by mile.
 */
export function checkpointIndexAt(checkpoints: Checkpoint[], mile: number): number {
  let lo = 0
  let hi = checkpoints.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (checkpoints[mid].mile <= mile) lo = mid
    else hi = mid - 1
  }
  const next = lo + 1
  if (next < checkpoints.length && checkpoints[next].mile - mile < mile - checkpoints[lo].mile) return next
  return lo
}

export interface SegmentProps {
  routeId: string
  level: RiskLevel
}

/**
 * Split a route into line pieces that each have one risk level, so the map can color
 * the road by the checkpoint that covers it. Boundaries fall halfway between checkpoints.
 */
export function riskSegments(route: RouteOption): Feature<LineString, SegmentProps>[] {
  const coords = route.polyline
  const cps = route.checkpoints
  if (coords.length < 2 || cps.length === 0) return []

  const miles = cumulativeMiles(coords, route.distance_miles)
  const features: Feature<LineString, SegmentProps>[] = []
  let current: LonLat[] = [coords[0]]
  let level = cps[checkpointIndexAt(cps, 0)].level

  const flush = () => {
    if (current.length >= 2) {
      features.push({
        type: 'Feature',
        properties: { routeId: route.id, level },
        geometry: { type: 'LineString', coordinates: current },
      })
    }
  }

  for (let i = 1; i < coords.length; i++) {
    // Level of the stretch between vertex i-1 and i, judged at its midpoint.
    const segLevel = cps[checkpointIndexAt(cps, (miles[i - 1] + miles[i]) / 2)].level
    if (segLevel !== level) {
      flush()
      current = [coords[i - 1]]
      level = segLevel
    }
    current.push(coords[i])
  }
  flush()
  return features
}

export interface CheckpointProps {
  routeId: string
  index: number
  level: RiskLevel
}

export function checkpointFeatures(routes: RouteOption[]): FeatureCollection<Point, CheckpointProps> {
  return {
    type: 'FeatureCollection',
    features: routes.flatMap((route) =>
      route.checkpoints.map((cp, index) => ({
        type: 'Feature' as const,
        properties: { routeId: route.id, index, level: cp.level },
        geometry: { type: 'Point' as const, coordinates: [cp.lon, cp.lat] },
      })),
    ),
  }
}

export function routeSegmentFeatures(routes: RouteOption[]): FeatureCollection<LineString, SegmentProps> {
  return { type: 'FeatureCollection', features: routes.flatMap(riskSegments) }
}

/** [[west, south], [east, north]] covering every route. */
export function boundsOf(routes: RouteOption[]): [LonLat, LonLat] | null {
  let w = Infinity
  let s = Infinity
  let e = -Infinity
  let n = -Infinity
  for (const r of routes) {
    for (const [lon, lat] of r.polyline) {
      w = Math.min(w, lon)
      s = Math.min(s, lat)
      e = Math.max(e, lon)
      n = Math.max(n, lat)
    }
  }
  return Number.isFinite(w) ? [[w, s], [e, n]] : null
}

/** Point at a fraction (0..1) of the way along a polyline, by distance. */
export function pointAlong(coords: LonLat[], fraction: number): LonLat {
  const miles = cumulativeMiles(coords, 1)
  const target = Math.min(1, Math.max(0, fraction))
  for (let i = 1; i < coords.length; i++) {
    if (miles[i] >= target) {
      const span = miles[i] - miles[i - 1]
      const t = span > 0 ? (target - miles[i - 1]) / span : 0
      return [
        coords[i - 1][0] + t * (coords[i][0] - coords[i - 1][0]),
        coords[i - 1][1] + t * (coords[i][1] - coords[i - 1][1]),
      ]
    }
  }
  return coords[coords.length - 1]
}

/**
 * Where the truck is on a route at `timeMs`, interpolated between checkpoint ETAs.
 * Before departure it is at the origin; after arrival, at the destination.
 */
export function truckPositionAt(
  route: RouteOption,
  timeMs: number,
): { position: LonLat; arrived: boolean } | null {
  const cps = route.checkpoints
  if (cps.length === 0) return null
  const times = cps.map((cp) => Date.parse(cp.eta))
  const last = cps.length - 1
  if (timeMs >= times[last]) return { position: [cps[last].lon, cps[last].lat], arrived: true }
  if (timeMs <= times[0]) return { position: [cps[0].lon, cps[0].lat], arrived: false }
  let i = 0
  while (times[i + 1] < timeMs) i++
  const span = times[i + 1] - times[i]
  const t = span > 0 ? (timeMs - times[i]) / span : 0
  return {
    position: [cps[i].lon + t * (cps[i + 1].lon - cps[i].lon), cps[i].lat + t * (cps[i + 1].lat - cps[i].lat)],
    arrived: false,
  }
}
