import { create } from 'zustand'

interface UiState {
  selectedRouteId: string | null
  hoveredRouteId: string | null
  forecastHour: number // 0-48, offset from departure
  showHeatmap: boolean
  selectRoute: (id: string | null) => void
  hoverRoute: (id: string | null) => void
  setForecastHour: (hour: number) => void
  toggleHeatmap: () => void
}

export const useUiStore = create<UiState>((set) => ({
  selectedRouteId: null,
  hoveredRouteId: null,
  forecastHour: 0,
  showHeatmap: true,
  selectRoute: (id) => set({ selectedRouteId: id }),
  hoverRoute: (id) => set({ hoveredRouteId: id }),
  setForecastHour: (hour) => set({ forecastHour: hour }),
  toggleHeatmap: () => set((s) => ({ showHeatmap: !s.showHeatmap })),
}))
