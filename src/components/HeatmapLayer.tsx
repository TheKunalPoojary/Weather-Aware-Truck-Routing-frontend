import type { ExpressionSpecification } from 'maplibre-gl'
import { useMemo } from 'react'
import { Layer, Source } from 'react-map-gl/maplibre'
import { heatmapGeoJSON, hourKey, midLatitude, radiusAtZoom0 } from '../lib/heatmap'
import { RISK_COLORS } from '../lib/risk'
import { useUiStore } from '../store/ui'
import type { HeatmapResponse } from '../types/api'

/*
 * Why soft circles instead of MapLibre's `heatmap` layer type:
 * a heatmap layer sums kernels, so the color depends on how many neighbouring grid
 * cells share a value. Cells at the edge of the corridor have fewer neighbours, so
 * the same risk level would show as different colors. Blurred circles colored by
 * each cell's own level give the same smooth look, and the color always matches the
 * risk legend.
 */

// Circle radius in grid cells: neighbouring blurred circles overlap into a continuous field.
const CELLS_PER_RADIUS = 1.0

const OPACITY_BY_LEVEL = [0, 0.38, 0.48, 0.58, 0.66] // Low is transparent

function colorFor(level: ExpressionSpecification): ExpressionSpecification {
  return ['match', level, 1, RISK_COLORS[1], 2, RISK_COLORS[2], 3, RISK_COLORS[3], 4, RISK_COLORS[4], RISK_COLORS[0]]
}

function opacityFor(level: ExpressionSpecification): ExpressionSpecification {
  return [
    'match',
    level,
    1,
    OPACITY_BY_LEVEL[1],
    2,
    OPACITY_BY_LEVEL[2],
    3,
    OPACITY_BY_LEVEL[3],
    4,
    OPACITY_BY_LEVEL[4],
    OPACITY_BY_LEVEL[0],
  ]
}

interface Props {
  data: HeatmapResponse
  beforeId?: string
}

/**
 * Corridor risk heatmap. The GeoJSON source is built once per plan; moving the
 * slider only swaps which `hN` property the color and opacity expressions read.
 */
export function HeatmapLayer({ data, beforeId }: Props) {
  const hour = useUiStore((s) => s.forecastHour)
  const visible = useUiStore((s) => s.showHeatmap)

  const geojson = useMemo(() => heatmapGeoJSON(data), [data])
  const radius = useMemo((): ExpressionSpecification => {
    const r0 = radiusAtZoom0(data.step_miles, midLatitude(data.points), CELLS_PER_RADIUS)
    // Exponential base 2: the radius doubles each zoom level, staying fixed on the ground.
    return ['interpolate', ['exponential', 2], ['zoom'], 0, r0, 16, r0 * 2 ** 16]
  }, [data])

  const paint = useMemo(() => {
    const level: ExpressionSpecification = ['coalesce', ['get', hourKey(hour)], 0]
    // sortKey draws worse levels on top where circles overlap.
    return { color: colorFor(level), opacity: opacityFor(level), sortKey: level }
  }, [hour])

  return (
    <Source id="heatmap" type="geojson" data={geojson}>
      <Layer
        id="heatmap"
        type="circle"
        beforeId={beforeId}
        layout={{ visibility: visible ? 'visible' : 'none', 'circle-sort-key': paint.sortKey }}
        paint={{
          'circle-radius': radius,
          'circle-color': paint.color,
          'circle-opacity': paint.opacity,
          'circle-blur': 1,
          'circle-pitch-alignment': 'map',
        }}
      />
    </Source>
  )
}
