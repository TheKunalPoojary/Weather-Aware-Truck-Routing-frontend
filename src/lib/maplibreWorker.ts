import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

// maplibre-gl v6 builds its worker URL at runtime ("./maplibre-gl-worker.mjs" next to
// its own module), so Vite never sees the file and leaves it out of the production
// build. Importing it with `?url` makes Vite emit it as a hashed asset, and we tell
// MapLibre where it is before the map is created. The library itself stays in its own
// lazily loaded chunk.
export const mapLib = import('maplibre-gl').then((maplibre) => {
  maplibre.setWorkerUrl(workerUrl)
  return maplibre
})
