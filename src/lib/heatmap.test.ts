import { describe, expect, it } from 'vitest'
import { heatmapGeoJSON, midLatitude, radiusAtZoom0 } from './heatmap'

describe('heatmapGeoJSON', () => {
  it('puts one property per hour on each point', () => {
    const fc = heatmapGeoJSON({
      plan_id: 'x',
      departure: '',
      hours: 2,
      step_miles: 10,
      points: [[-90, 40]],
      risk: [[0, 2, 4]],
    })
    expect(fc.features).toHaveLength(1)
    expect(fc.features[0].properties).toEqual({ h0: 0, h1: 2, h2: 4 })
    expect(fc.features[0].geometry.coordinates).toEqual([-90, 40])
  })
})

describe('radiusAtZoom0', () => {
  it('scales with spacing and shrinks toward the equator', () => {
    const r40 = radiusAtZoom0(20, 40, 1)
    expect(radiusAtZoom0(40, 40, 1)).toBeCloseTo(r40 * 2)
    expect(radiusAtZoom0(20, 0, 1)).toBeLessThan(r40)
  })
})

describe('midLatitude', () => {
  it('is halfway between the extremes', () => {
    expect(midLatitude([[0, 30], [0, 50], [0, 35]])).toBe(40)
    expect(midLatitude([])).toBe(0)
  })
})
