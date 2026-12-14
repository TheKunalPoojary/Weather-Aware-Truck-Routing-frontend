// Shapes of the backend API. Keep in sync with backend/routing/api/serializers.py.

export type RiskLevel = 0 | 1 | 2 | 3 | 4 // Low, Moderate, High, Severe, No Travel

export type SamplingInterval = 10 | 25 | 50

export interface Place {
  lat: number
  lon: number
  label?: string
}

export interface PlanRequest {
  origin: Place
  destination: Place
  departure: string // ISO 8601
  load_lbs: number
  interval_miles: SamplingInterval
}

export interface Weather {
  wind_mph: number
  rain_in_hr: number
  snow_in_hr: number
}

export interface Checkpoint {
  lat: number
  lon: number
  mile: number
  eta: string
  weather: Weather
  level: RiskLevel
  levels: { wind: RiskLevel; rain: RiskLevel; snow: RiskLevel }
  reason: string
}

export interface RouteSummary {
  miles_by_level: Record<RiskLevel, number>
  avg_risk: number
  max_level: RiskLevel
}

export interface RouteOption {
  id: string
  rank: number // 1 = recommended
  polyline: [number, number][] // [lon, lat]
  distance_miles: number
  duration_seconds: number
  checkpoints: Checkpoint[]
  summary: RouteSummary
}

export interface PlanResponse {
  plan_id: string
  provider: 'here' | 'osrm'
  departure: string
  load_lbs: number
  interval_miles: SamplingInterval
  routes: RouteOption[] // fastest first, ids A, B, C
  recommended_id: string
  recommendation_reason: string
  ranking: string[] // route ids, best first
  blocked: boolean // every route crosses No Travel conditions
}

export interface GeocodeResult {
  label: string
  lat: number
  lon: number
}

export interface HeatmapResponse {
  plan_id: string
  departure: string
  hours: number // last forecast hour; risk rows have hours + 1 values
  step_miles: number // grid spacing
  points: [number, number][] // [lon, lat]
  risk: RiskLevel[][] // risk[point][hour]
}
