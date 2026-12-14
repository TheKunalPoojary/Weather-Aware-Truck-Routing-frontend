import type { GeocodeResult, HeatmapResponse, PlanRequest, PlanResponse } from '../types/api'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(response.status, body.detail ?? JSON.stringify(body))
  }
  return body as T
}

export const api = {
  health: () => request<{ status: string }>('/api/health/'),
  plan: (payload: PlanRequest) =>
    request<PlanResponse>('/api/plan/', { method: 'POST', body: JSON.stringify(payload) }),
  heatmap: (planId: string) => request<HeatmapResponse>(`/api/heatmap/?plan_id=${encodeURIComponent(planId)}`),
  geocode: (q: string, signal?: AbortSignal) =>
    request<{ results: GeocodeResult[] }>(`/api/geocode/?q=${encodeURIComponent(q)}`, { signal }),
}
