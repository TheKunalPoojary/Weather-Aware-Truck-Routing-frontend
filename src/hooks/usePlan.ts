import { useMutation } from '@tanstack/react-query'
import { api } from '../api/client'
import { useUiStore } from '../store/ui'
import type { PlanRequest } from '../types/api'

export function usePlan() {
  return useMutation({
    mutationFn: (payload: PlanRequest) => api.plan(payload),
    onSuccess: (plan) => {
      const ui = useUiStore.getState()
      ui.selectRoute(plan.recommended_id)
      ui.hoverRoute(null)
      ui.setForecastHour(0)
    },
  })
}
