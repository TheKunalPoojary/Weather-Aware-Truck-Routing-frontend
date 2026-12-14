import { describe, expect, it } from 'vitest'
import type { Checkpoint, RiskLevel, RouteOption } from '../types/api'
import {
  boundsOf,
  checkpointIndexAt,
  cumulativeMiles,
  haversineMiles,
  pointAlong,
  riskSegments,
  truckPositionAt,
} from './geo'

function cp(mile: number, level: RiskLevel = 0): Checkpoint {
  return {
    lat: 0,
    lon: 0,
    mile,
    eta: '',
    weather: { wind_mph: 0, rain_in_hr: 0, snow_in_hr: 0 },
    level,
    levels: { wind: level, rain: 0, snow: 0 },
    reason: '',
  }
}

function route(polyline: [number, number][], distance: number, checkpoints: Checkpoint[]): RouteOption {
  return {
    id: 'A',
    rank: 1,
    polyline,
    distance_miles: distance,
    duration_seconds: 0,
    checkpoints,
    summary: { miles_by_level: { 0: distance, 1: 0, 2: 0, 3: 0, 4: 0 }, avg_risk: 0, max_level: 0 },
  }
}

// 11 points along the equator, 0.1 degree apart; total scaled to 100 miles.
const LINE: [number, number][] = Array.from({ length: 11 }, (_, i) => [i / 10, 0])

describe('haversineMiles', () => {
  it('matches a known distance', () => {
    // Chicago to Denver, ~920 miles great-circle.
    expect(haversineMiles([-87.6298, 41.8781], [-104.9903, 39.7392])).toBeCloseTo(920, -1)
  })
})

describe('cumulativeMiles', () => {
  it('scales to the reported route length', () => {
    const miles = cumulativeMiles(LINE, 100)
    expect(miles[0]).toBe(0)
    expect(miles[5]).toBeCloseTo(50)
    expect(miles[10]).toBeCloseTo(100)
  })
})

describe('checkpointIndexAt', () => {
  const cps = [cp(0), cp(25), cp(50), cp(60)]
  it.each([
    [0, 0],
    [12, 0],
    [13, 1],
    [37, 1],
    [38, 2],
    [56, 3],
    [100, 3],
  ])('mile %d belongs to checkpoint %d', (mile, index) => {
    expect(checkpointIndexAt(cps, mile)).toBe(index)
  })
})

describe('riskSegments', () => {
  it('returns one segment when every checkpoint has the same level', () => {
    const segments = riskSegments(route(LINE, 100, [cp(0), cp(50), cp(100)]))
    expect(segments).toHaveLength(1)
    expect(segments[0].geometry.coordinates).toHaveLength(11)
  })

  it('splits where the covering checkpoint changes level', () => {
    // Checkpoint at 50 is Severe: it covers miles 25..75.
    const segments = riskSegments(route(LINE, 100, [cp(0), cp(50, 3), cp(100)]))
    expect(segments.map((s) => s.properties.level)).toEqual([0, 3, 0])
    // Pieces join end to start, so the line has no gaps.
    for (let i = 1; i < segments.length; i++) {
      const prev = segments[i - 1].geometry.coordinates
      expect(segments[i].geometry.coordinates[0]).toEqual(prev[prev.length - 1])
    }
  })

  it('handles empty input', () => {
    expect(riskSegments(route([], 0, []))).toEqual([])
  })
})

describe('boundsOf', () => {
  it('covers every route', () => {
    expect(boundsOf([route([[1, 2], [3, -4]], 1, []), route([[-5, 0]], 1, [])])).toEqual([
      [-5, -4],
      [3, 2],
    ])
  })
  it('returns null for nothing', () => {
    expect(boundsOf([])).toBeNull()
  })
})

describe('pointAlong', () => {
  it('finds the midpoint by distance', () => {
    const [lon, lat] = pointAlong(LINE, 0.5)
    expect(lon).toBeCloseTo(0.5)
    expect(lat).toBeCloseTo(0)
  })
})

describe('truckPositionAt', () => {
  const t0 = Date.parse('2026-12-14T00:00:00Z')
  const withEtas = route([[0, 0], [1, 0]], 100, [
    { ...cp(0), lon: 0, eta: new Date(t0).toISOString() },
    { ...cp(50), lon: 0.5, eta: new Date(t0 + 3_600_000).toISOString() },
    { ...cp(100), lon: 1, eta: new Date(t0 + 3 * 3_600_000).toISOString() },
  ])

  it('interpolates between checkpoint ETAs', () => {
    expect(truckPositionAt(withEtas, t0 + 1_800_000)?.position[0]).toBeCloseTo(0.25)
    expect(truckPositionAt(withEtas, t0 + 2 * 3_600_000)?.position[0]).toBeCloseTo(0.75)
  })

  it('stays at the ends outside the trip', () => {
    expect(truckPositionAt(withEtas, t0 - 1)).toEqual({ position: [0, 0], arrived: false })
    expect(truckPositionAt(withEtas, t0 + 10 * 3_600_000)).toEqual({ position: [1, 0], arrived: true })
  })
})
