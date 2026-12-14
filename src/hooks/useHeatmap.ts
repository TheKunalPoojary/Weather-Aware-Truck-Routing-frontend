import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'

/** Corridor heatmap for a plan. Loaded once per plan; the slider never refetches. */
export function useHeatmap(planId: string | undefined) {
  return useQuery({
    queryKey: ['heatmap', planId],
    queryFn: () => api.heatmap(planId!),
    enabled: Boolean(planId),
    staleTime: Infinity,
  })
}
