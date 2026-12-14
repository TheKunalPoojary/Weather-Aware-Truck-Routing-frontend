import { Component, type ReactNode } from 'react'

interface State {
  error: Error | null
}

/** Keeps the form and route cards usable if the map fails (e.g. WebGL unavailable). */
export class MapErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="map-error" role="alert">
          <strong>The map could not be displayed.</strong>
          <p>Your browser may not support WebGL. Route results are still listed on the left.</p>
        </div>
      )
    }
    return this.props.children
  }
}
