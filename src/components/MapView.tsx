import 'maplibre-gl/dist/maplibre-gl.css'
import type { ExpressionSpecification } from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import Map, {
  Layer,
  type MapLayerMouseEvent,
  type MapRef,
  Marker,
  NavigationControl,
  Popup,
  Source,
} from 'react-map-gl/maplibre'
import { mapLib } from '../lib/maplibreWorker'
import { boundsOf, checkpointFeatures, pointAlong, routeSegmentFeatures } from '../lib/geo'
import { RISK_COLORS, formatDuration } from '../lib/risk'
import { useUiStore } from '../store/ui'
import type { HeatmapResponse, PlanResponse } from '../types/api'
import { CheckpointPopup } from './CheckpointPopup'
import { HeatmapLayer } from './HeatmapLayer'
import { TruckMarkers } from './TruckMarkers'

const MAP_STYLE = import.meta.env.VITE_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/positron'

// Continental US view until a plan is loaded.
const INITIAL_VIEW = { longitude: -96, latitude: 38.5, zoom: 3.6 }
const FIT_PADDING = { top: 60, bottom: 140, left: 60, right: 60 }
// Stagger route labels along their lines so they do not stack on top of each other.
const LABEL_POSITIONS = [0.5, 0.35, 0.65]

const ROUTE_LAYER = 'route-line'
const CHECKPOINT_LAYER = 'checkpoint-circle'
const INTERACTIVE_LAYERS = [CHECKPOINT_LAYER, ROUTE_LAYER]

const levelColor: ExpressionSpecification = [
  'match',
  ['get', 'level'],
  0,
  RISK_COLORS[0],
  1,
  RISK_COLORS[1],
  2,
  RISK_COLORS[2],
  3,
  RISK_COLORS[3],
  RISK_COLORS[4],
]

/** Expression that picks a value by whether the feature's route is selected, hovered, or neither. */
function byRoute<T extends number | string>(
  selected: string | null,
  hovered: string | null,
  [sel, hov, other]: [T, T, T],
): ExpressionSpecification {
  return [
    'case',
    ['==', ['get', 'routeId'], selected ?? ''],
    sel,
    ['==', ['get', 'routeId'], hovered ?? ''],
    hov,
    other,
  ] as ExpressionSpecification
}

interface Props {
  plan: PlanResponse | undefined
  heatmap: HeatmapResponse | undefined
}

interface CheckpointRef {
  planId: string
  routeId: string
  index: number
}

export function MapView({ plan, heatmap }: Props) {
  const mapRef = useRef<MapRef>(null)
  const selected = useUiStore((s) => s.selectedRouteId)
  const hovered = useUiStore((s) => s.hoveredRouteId)
  const selectRoute = useUiStore((s) => s.selectRoute)
  const hoverRoute = useUiStore((s) => s.hoverRoute)
  const [popup, setPopup] = useState<CheckpointRef | null>(null)
  const [cursor, setCursor] = useState('')

  const routes = useMemo(() => plan?.routes ?? [], [plan])
  // Heavy GeoJSON is rebuilt only when a new plan arrives; selection changes only touch paint.
  const segments = useMemo(() => routeSegmentFeatures(routes), [routes])
  const points = useMemo(() => checkpointFeatures(routes), [routes])

  useEffect(() => {
    const bounds = boundsOf(routes)
    if (bounds) mapRef.current?.fitBounds(bounds, { padding: FIT_PADDING, duration: 800 })
  }, [routes])

  const paint = useMemo(
    () => ({
      casingWidth: byRoute(selected, hovered, [9, 7, 5]),
      lineWidth: byRoute(selected, hovered, [6, 4.5, 3]),
      lineOpacity: byRoute(selected, hovered, [1, 0.9, 0.45]),
      sortKey: byRoute(selected, hovered, [2, 1, 0]),
      radius: byRoute(selected, hovered, [6, 4.5, 3]),
      pointOpacity: byRoute(selected, hovered, [1, 0.9, 0.4]),
    }),
    [selected, hovered],
  )

  const onClick = (e: MapLayerMouseEvent) => {
    const feature = e.features?.[0]
    if (!feature) return
    const routeId = feature.properties.routeId as string
    selectRoute(routeId)
    if (feature.layer.id === CHECKPOINT_LAYER) {
      setPopup({ planId: plan?.plan_id ?? '', routeId, index: feature.properties.index as number })
    }
  }

  const onMouseMove = (e: MapLayerMouseEvent) => {
    const routeId = (e.features?.[0]?.properties.routeId as string | undefined) ?? null
    setCursor(routeId ? 'pointer' : '')
    if (routeId !== hovered) hoverRoute(routeId)
  }

  const onMouseLeave = () => {
    setCursor('')
    hoverRoute(null)
  }

  // A popup from an earlier plan is ignored rather than cleared in an effect.
  const activePopup = popup?.planId === plan?.plan_id ? popup : null
  const popupRoute = activePopup ? routes.find((r) => r.id === activePopup.routeId) : undefined
  const popupCheckpoint = activePopup ? popupRoute?.checkpoints[activePopup.index] : undefined
  const first = routes[0]?.polyline[0]
  const last = routes[0]?.polyline[routes[0].polyline.length - 1]

  return (
    <Map
      mapLib={mapLib}
      ref={mapRef}
      initialViewState={INITIAL_VIEW}
      mapStyle={MAP_STYLE}
      style={{ width: '100%', height: '100%' }}
      interactiveLayerIds={INTERACTIVE_LAYERS}
      onClick={onClick}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      cursor={cursor}
    >
      <NavigationControl position="top-right" />

      <Source id="routes" type="geojson" data={segments}>
        <Layer
          id="route-casing"
          type="line"
          layout={{ 'line-join': 'round', 'line-cap': 'round', 'line-sort-key': paint.sortKey }}
          paint={{ 'line-color': '#ffffff', 'line-width': paint.casingWidth, 'line-opacity': paint.lineOpacity }}
        />
        <Layer
          id={ROUTE_LAYER}
          type="line"
          layout={{ 'line-join': 'round', 'line-cap': 'round', 'line-sort-key': paint.sortKey }}
          paint={{ 'line-color': levelColor, 'line-width': paint.lineWidth, 'line-opacity': paint.lineOpacity }}
        />
      </Source>

      <Source id="checkpoints" type="geojson" data={points}>
        <Layer
          id={CHECKPOINT_LAYER}
          type="circle"
          layout={{ 'circle-sort-key': paint.sortKey }}
          paint={{
            'circle-color': levelColor,
            'circle-radius': paint.radius,
            'circle-opacity': paint.pointOpacity,
            'circle-stroke-color': '#ffffff',
            'circle-stroke-width': 1.5,
            'circle-stroke-opacity': paint.pointOpacity,
          }}
        />
      </Source>

      {/* Heatmap sits under the routes so lines and checkpoints stay readable. */}
      {heatmap && heatmap.plan_id === plan?.plan_id && <HeatmapLayer data={heatmap} beforeId="route-casing" />}

      {plan && <TruckMarkers plan={plan} />}

      {first && (
        <Marker longitude={first[0]} latitude={first[1]} anchor="bottom">
          <div className="pin pin-origin" title="Origin" />
        </Marker>
      )}
      {last && (
        <Marker longitude={last[0]} latitude={last[1]} anchor="bottom">
          <div className="pin pin-destination" title="Destination" />
        </Marker>
      )}

      {routes.map((route, i) => {
        const [lon, lat] = pointAlong(route.polyline, LABEL_POSITIONS[i % LABEL_POSITIONS.length])
        const isRecommended = route.id === plan?.recommended_id
        return (
          <Marker key={route.id} longitude={lon} latitude={lat} anchor="center">
            <button
              type="button"
              className={`route-label${route.id === selected ? ' selected' : ''}`}
              style={{ borderColor: RISK_COLORS[route.summary.max_level] }}
              onClick={(e) => {
                e.stopPropagation()
                selectRoute(route.id)
              }}
              onMouseEnter={() => hoverRoute(route.id)}
              onMouseLeave={() => hoverRoute(null)}
            >
              <strong>{route.id}</strong> {formatDuration(route.duration_seconds)}
              {isRecommended && <span className="star" aria-label="Recommended">★</span>}
            </button>
          </Marker>
        )
      })}

      {popupRoute && popupCheckpoint && (
        <Popup
          longitude={popupCheckpoint.lon}
          latitude={popupCheckpoint.lat}
          anchor="bottom"
          offset={10}
          maxWidth="280px"
          onClose={() => setPopup(null)}
          closeOnClick={false}
        >
          <CheckpointPopup routeId={popupRoute.id} checkpoint={popupCheckpoint} />
        </Popup>
      )}
    </Map>
  )
}
