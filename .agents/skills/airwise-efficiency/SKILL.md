---
name: airwise-efficiency
description: >-
  Optimizes frontend and backend runtime performance, Vite bundle size, React rendering efficiency, API request deduplication/debouncing, Express in-memory TTL caching, and Core Web Vitals (LCP, CLS, INP) in AirWise. Use when profiling, shrinking bundles, reducing redundant network calls, or tuning responsiveness.
---

# AirWise Efficiency & Performance (100% Optimization Runbook)

Use this skill to ensure AirWise loads fast, keeps bundle size lean, avoids wasted upstream API calls, and stays silky smooth during typing, map panning, and AI chats.

## Non-Negotiable 100% Gates

1. **Lean Production Bundle & Route Code-Splitting**:
   - Heavy routes—especially `CommunityPage.jsx` (which pulls in `leaflet` and `react-leaflet`)—must be lazy-loaded via `React.lazy()` + `<Suspense>` so the initial landing page (`/`) does not download map libraries unnecessarily.
   - `vite.config.js` configures clean `manualChunks` (e.g., splitting `react-vendor`, `leaflet-vendor`, `lucide-vendor`) with zero oversized monolithic warnings (`> 500 kB`).
2. **Zero Redundant Re-renders & Derived Computations**:
   - `useAirWiseStore.jsx` memoizes context value (`useMemo`) and action callbacks (`useCallback`) so unrelated consumer components do not re-render when chat messages or unrelated slices update.
   - Expensive array filtering/sorting/window computations use `useMemo`.
3. **Request Efficiency (Debounce + Cancellation + Deduplication)**:
   - Location search (`DashboardLayout.jsx`) debounces user keystrokes (`>= 250ms`) AND aborts stale in-flight fetches via `AbortController`.
   - `conditions` and `communityZones` fetches abort when coordinates change rapidly before completion.
4. **Backend Caching & Compression (`server/index.js`)**:
   - **TTL Response Cache**: Cache `/api/conditions` and `/api/community-zones` per rounded coordinate grid (e.g., `lat.toFixed(2), lon.toFixed(2)`) for ~5–10 minutes, and `/api/geocode` for ~30 minutes, preventing duplicate upstream calls and slashing response latency from ~500ms to `< 5ms`.
   - **Map Tile Caching**: Set appropriate `Cache-Control` headers (`public, max-age=86400`) on proxied `/api/map-tiles/:z/:x/:y.png` responses so Leaflet tiles are cached by the browser instead of re-fetched on every pan.
   - **Bounded Caches**: Every in-memory `Map` cache enforces a max entry cap (LRU/FIFO eviction) so backend memory never leaks over time.
5. **Layout Stability (Zero CLS) & Smooth Scrolling**:
   - Sticky sidebar and AI panel use `overflow-x: clip` (never `overflow: hidden` breaking sticky).
   - Fixed/skeleton dimensions on `AqiOverviewCard`, `ConditionsCard`, `BestWindowCard`, and Leaflet map container prevent Cumulative Layout Shift (CLS = 0) when live data finishes loading.
   - Chat scroll uses internal container `scrollTo` (never `scrollIntoView` scrolling the outer document).
6. **Clean Asset & Font Loading**:
   - `lucide-react` uses named imports (tree-shakeable), never `import * as Icons`.
   - Google Fonts (`index.html`) uses `preconnect` and `display=swap`.

---

## Step 1: Baseline Measurement & Code Audit

Run Vite build and inspect bundle chunk sizes and performance hot spots:

```powershell
# 1. Measure baseline Vite production bundle sizes
npm run build

# 2. Check for wildcard icon imports that break tree-shaking
rg -n "import \*\s+as" src/

# 3. Check for React.lazy usage in App.jsx
rg -n "lazy\(" src/

# 4. Check useAirWiseStore context value memoization and debouncing
rg -n "useMemo|useCallback|AbortController|setTimeout" src/
```

Inspect `src/App.jsx`, `src/hooks/useAirWiseStore.jsx`, `src/layouts/DashboardLayout.jsx`, `vite.config.js`, and `server/index.js`.

---

## Step 2: Optimization Checklist

1. **Code Splitting (`src/App.jsx` & `vite.config.js`)**:
   - Lazy-load `CommunityPage`, `FamilyPage`, `DailyPlanPage`, `IndoorHacksPage`, `ImpactPage` (keeping `HomePage` eager or cleanly suspended with a lightweight skeleton matching card height).
   - Configure `build.rollupOptions.output.manualChunks` in `vite.config.js` to separate `leaflet` + `react-leaflet`, `react-router-dom` + `react-dom` + `react`, and `lucide-react`.
2. **Backend TTL Caching (`server/index.js`)**:
   - Implement a small reusable `TtlCache` helper (max entries e.g. `200`, configurable TTL ms).
   - Cache `/api/conditions` (5 min TTL, keyed by rounded `lat,lon`), `/api/geocode` (30 min TTL, keyed by normalized lowercase query), `/api/reverse-geocode` (30 min TTL), and `/api/community-zones` (10 min TTL).
   - Deduplicate concurrent identical upstream fetches (in-flight `Promise` map) to prevent thundering herds.
   - Add `Cache-Control: public, max-age=86400` to `/api/map-tiles` PNG responses.
3. **Frontend Memoization & Debounce**:
   - Ensure `useAirWiseStore.jsx` wraps the context provider `value` in `useMemo` and exposes stable `useCallback` handlers.
   - Ensure location autocomplete debounces (`250–300ms`) and aborts superseded requests.
   - Ensure `ChatMarkdown.jsx` is wrapped in `React.memo` so typing in the chat input does not re-parse all historical assistant messages on every keystroke!
4. **Leaflet Map Efficiency (`CommunityPage.jsx`)**:
   - Reuse tile layer cleanly, keep `ResizeObserver` debounced/cleaned up on unmount, and avoid recreating marker icon objects on every render.

---

## Step 3: Verification

1. Run `npm run build` and compare initial JS chunk size before vs after (confirm `leaflet` is split into its own lazy chunk, not loaded on `/`).
2. Benchmark `/api/conditions?lat=28.6139&lon=77.2090` twice in a row (cold vs warm cache) and verify the second call completes in `< 15ms` without hitting upstream again.
3. Run `npm test` and verify zero regressions in component/service behavior.
