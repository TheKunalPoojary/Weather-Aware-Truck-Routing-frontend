import type { FeatureCollection, Point } from 'geojson'
import type { HeatmapResponse } from '../types/api'

/** Property name holding the risk level for a forecast hour, e.g. "h12". */
export const hourKey = (hour: number) => `h${hour}`

/**
 * One point per grid cell with a property per hour (h0..h48). The map layer reads
 * `['get', 'h' + hour]`, so moving the slider only changes a paint property.
 */
export function heatmapGeoJSON(data: HeatmapResponse): FeatureCollection<Point, Record<string, number>> {
  return {
    type: 'FeatureCollection',
    features: data.points.map((coordinates, i) => {
      const properties: Record<string, number> = {}
      data.risk[i].forEach((level, hour) => {
        properties[hourKey(hour)] = level
      })
      return { type: 'Feature', properties, geometry: { type: 'Point', coordinates } }
    }),
  }
}

const METERS_PER_MILE = 1609.344
// Web Mercator: meters per pixel at zoom 0 on the equator (512px tiles).
const METERS_PER_PIXEL_Z0 = 78271.517

/**
 * Heatmap kernel radius in pixels at zoom 0, so the radius tracks the grid spacing on the
 * ground at every zoom (it doubles per zoom level via an exponential expression).
 */
export function radiusAtZoom0(stepMiles: number, latitude: number, cellsPerRadius: number): number {
  const metersPerPixel = METERS_PER_PIXEL_Z0 * Math.cos((latitude * Math.PI) / 180)
  return (stepMiles * METERS_PER_MILE * cellsPerRadius) / metersPerPixel
}

export function midLatitude(points: [number, number][]): number {
  if (points.length === 0) return 0
  let min = Infinity
  let max = -Infinity
  for (const [, lat] of points) {
    min = Math.min(min, lat)
    max = Math.max(max, lat)
  }
  return (min + max) / 2
}
