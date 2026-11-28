# AirWise — Your Family’s Pollution Copilot

AirWise helps households navigate urban winter smog and elevated air pollution by combining **live environmental telemetry**, **weather dispersion context**, **family routine profiles**, and **AI reasoning** into actionable daily decisions.

## Problem & Solution

Urban air quality spikes vary sharply by hour, wind dispersion, and neighborhood corridor—yet generic AQI dashboards only display raw numbers. AirWise answers what each household member should actually do today, *when* to schedule outdoor activity, *why* it matters, and *what estimated difference* routine swaps make.

## Architecture

```text
React 18 + Vite 6 Client (src/)
 ├── Services (src/services/*) ──► Fetch timeout, typed ApiError, AbortSignal
 ├── State Store (src/hooks/AirWiseProvider.jsx) ──► Live telemetry + localStorage persistence
 └── Lazy-loaded Routes (Home, Family, Daily Plan, Indoor Hacks, Impact, Community Map)
        │
        ▼ /api/* (Express Proxy — server/index.js)
 ├── routes/conditions.js  ──► Open-Meteo AQI/Weather (+ optional OpenWeather upgrade), TTL cache
 ├── routes/location.js    ──► Geoapify city-prioritized forward/reverse geocode & tile proxy
 ├── routes/ai.js          ──► Context-grounded AI assistant + dynamic family planner + output filter
 └── middleware/security.js ──► CSP, security headers, CORS allowlist, rate limiting, observability
```

## Core Design Principles

- **Zero Fake/Mock Data**: No hardcoded AQI/weather numbers, sample family personas, or fabricated community reports. Failures surface honest error/retry UI.
- **Provider Privacy & Prompt-Injection Defense**: API keys never enter client source or `dist/` bundles. System instructions and server-side output sanitization (`sanitizeAiReply`) prevent model/provider/key exposure.
- **Dynamic Daily Plan**: Hourly AQI forecast brackets (`<=50`, `<=100`, `<=150`, `>150`) and wind speed dynamically drive each time window's guidance and filter to arbitrary user-added family members.
- **Trust & Transparency**: UI explicitly distinguishes **Live Feed** telemetry, **AI Recommendations**, **Estimated Impact** (qualitative assumptions, no synthetic percentage claims), and **Browser-Local Field Notes**.

## Security, Accessibility & Performance

- **Security**: Helmet-grade headers + CSP, restricted CORS (`ALLOWED_ORIGINS`), `64kb` body cap, IP rate limiting, strict lat/lon and `/api/map-tiles` coordinate validation, upstream `AbortSignal.timeout`, key-redacted error logging, and safe markdown rendering (`http:`/`https:` links only).
- **Accessibility**: WCAG-aligned contrast (`--text-muted: #56635d`), skip-to-content link, semantic landmarks, focus-trapped accessible modals (`Modal.jsx`), `aria-live="polite"` chat log, `role="progressbar"`, `role="alert"` error banners, `36px+` icon targets, and `prefers-reduced-motion` support.
- **Efficiency**: Route-level `React.lazy()` code splitting (keeping Leaflet JS `154.49 kB` and CSS `15.61 kB` off `/`), bounded server `TtlCache` + in-flight request deduplication (`1760ms` cold -> `16ms` warm cached conditions), and `320ms` debounced location search.

## Setup & Scripts

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and configure `GEMINI_API_KEY`, `GEOAPIFY_API_KEY`, and optionally `OPENWEATHER_API_KEY`.

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Express API (`:3001`) and Vite dev server (`:5173`) |
| `npm run lint` | Run ESLint across `src/`, `server/`, and `tests/` |
| `npm test` | Run Vitest unit, integration, security, a11y, and API test suites |
| `npm run test:coverage` | Run Vitest with V8 coverage reporting |
| `npm run build` | Build production bundle into `dist/` |
| `npm start` | Serve Express API and built `dist/` SPA from a single production server |

## Current Architectural Scope & Limitations

- Family profiles, habit toggles, and local field notes persist in browser `localStorage` (single-device session, no multi-user auth/database).
- Rate limiting and TTL caching run in-memory per Node process.
