# Weather-Aware Truck Routing — Frontend (React)

React + MapLibre UI for picking the safest truck route by weather along the way, load
weight and travel time. It talks to the [Django API](https://github.com/TheKunalPoojary/Weather-Aware-Truck-Routing-backend).

- **Backend repo:** [Weather-Aware-Truck-Routing-backend](https://github.com/TheKunalPoojary/Weather-Aware-Truck-Routing-backend)
- **Live demo:** _add the hosted URL here_
- **Walkthrough:** _add the Loom link here_

## What it does

- Enter origin, destination, departure date/time, load weight and a sampling interval (10 / 25 / 50 mi).
- Get 3 route options from a routing API.
- Sample weather at each checkpoint at the truck's **estimated arrival time** there.
- Classify risk with the wind / rain / snow thresholds and load rules.
- Recommend a route: fewest Severe miles, then fewest High miles, then lowest average risk,
  then shortest time, and say why in plain words.
- Map every route colored by risk, with checkpoints (ETA, weather, level, reason), route
  labels and summary cards.
- Weather-risk heatmap along the trip corridor with a 0–48 h forecast slider, play button and
  truck markers showing where each truck would be at that hour.

No API keys are needed: OSRM, Photon, Open-Meteo and OpenFreeMap are free. Add a HERE key to
route with a real truck profile that honors the load weight.

## Stack

| Layer | Choice |
|---|---|
| UI | React 19, Vite, TypeScript |
| Map | MapLibre GL via `react-map-gl`, OpenFreeMap Positron base map (no key) |
| Data | TanStack Query (server state), Zustand (UI state) |
| Tests | Vitest, oxlint |

## Project layout

```
src/
  api/          fetch client for the backend API
  components/   RouteForm, PlaceInput, RouteCards, MapView, HeatmapLayer, HeatmapSlider,
                TruckMarkers, CheckpointPopup, Legend, MapErrorBoundary
  hooks/        usePlan, useHeatmap (TanStack Query)
  store/        UI state: selected/hovered route, forecast hour, heatmap toggle
  lib/          risk colors and labels, geometry helpers, heatmap GeoJSON (unit tested)
  types/        API response types
```

## How the map stays smooth

- Routes are drawn as line segments colored by each checkpoint's risk level. Selecting or
  hovering a route only changes paint properties, so nothing is rebuilt.
- The heatmap data is fetched once per plan (~45 KB). The frontend builds GeoJSON once with
  one property per forecast hour (`h0`…`h48`); the slider only changes which property the
  layer reads. Measured cost per slider step: ~1 ms.
- The heatmap is drawn as soft blurred circles colored by each cell's own risk level rather
  than MapLibre's density `heatmap` layer, so colors always match the legend.
- Truck markers show where each route's truck would be at the selected hour, interpolated
  between checkpoint ETAs.

## Run locally

Requirements: Node 20+, pnpm. Start the [backend](https://github.com/TheKunalPoojary/Weather-Aware-Truck-Routing-backend) on port 8000 first.

```bash
pnpm install
pnpm dev        # http://localhost:5173, proxies /api to http://localhost:8000
```

## Configuration

Copy `.env.example` to `.env` if you need to change anything:

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend URL in production (e.g. `https://your-api.onrender.com`). Leave empty in dev. |
| `VITE_MAP_STYLE_URL` | Any MapLibre style URL. Default: OpenFreeMap Positron. |

## Deploy

Any static host works (Vercel, Netlify, Render static site, Cloudflare Pages):

- Build command: `pnpm build`, output directory: `dist`
- Set `VITE_API_BASE_URL` to the backend URL at build time
- Add the frontend's URL to the backend's `CORS_ALLOWED_ORIGINS`

## Tests and lint

```bash
pnpm test
pnpm lint
pnpm build      # also type-checks
```
