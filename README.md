# AirWise — Your Family's Pollution Copilot 🍃

[![Live Demo](https://img.shields.io/badge/Live%20Demo-air--wise--ai--neon.vercel.app-10b981?style=for-the-badge&logo=vercel)](https://air-wise-ai-neon.vercel.app/)
[![Tests](https://img.shields.io/badge/Tests-54%20Passing-brightgreen?style=for-the-badge&logo=vitest)](https://github.com/GovindaSaiKiran/AirWise-AI)
[![Accessibility](https://img.shields.io/badge/WCAG%202.2%20AA-Verified%20(axe--core)-blue?style=for-the-badge)](https://github.com/GovindaSaiKiran/AirWise-AI)
[![License](https://img.shields.io/badge/License-MIT-purple?style=for-the-badge)](LICENSE)

> **Real-time environmental telemetry, weather dispersion physics, and personalized AI guidance engineered for families navigating urban winter smog.**

---

## 🌐 Live Deployments

- **Production App**: [https://air-wise-ai-neon.vercel.app/](https://air-wise-ai-neon.vercel.app/)
- **Mirror Deployment**: [https://air-wise-5ab4dfbe8-taninkivinda-9903s-projects.vercel.app/](https://air-wise-5ab4dfbe8-taninkivinda-9903s-projects.vercel.app/)
- **GitHub Repository**: [https://github.com/GovindaSaiKiran/AirWise-AI](https://github.com/GovindaSaiKiran/AirWise-AI)

---

## 📖 The Problem & Solution

Urban air pollution spikes vary drastically by neighborhood corridor, hour of the day, wind speed, and thermal inversions. Traditional AQI apps merely show a generic number (e.g. *"AQI 168 - Unhealthy"*) with generic warnings, leaving households confused about daily decisions:
- *Can my toddler play in the park this morning?*
- *When is the safest 2-hour window for an outdoor run today?*
- *Should my asthmatic parent open the balcony windows?*
- *Which route or commute window minimizes particulate exposure?*

**AirWise** transforms raw telemetry into an **interactive family pollution copilot**:
1. **Live Grounded Data**: Fetches real-time US AQI (PM2.5, PM10, Ozone, NO2) and meteorological dispersion factors (wind speed, humidity, temperature).
2. **Personalized Family Profiles**: Tailors actionable precautions to infants, elders, outdoor commuters, students, and athletes.
3. **Dynamic Daily Window Planner**: Evaluates hourly forecast brackets to calculate the day's safest outdoor activity window.
4. **Context-Grounded AI Assistant**: An intelligent conversational agent that provides health reasoning based strictly on real local telemetry—with zero fabricated numbers or provider leaks.
5. **Interactive Neighborhood Map & Field Notes**: Hyperlocal community observation points and offline-resilient field logging.

---

## 🚀 Key Features Across the 6 Application Pages

| Page | Capability | Engineering Highlight |
| :--- | :--- | :--- |
| **🏠 Overview (Home)** | Real-time AQI gauge, pollutant breakdown (PM2.5, PM10, O3, NO2, CO), weather context, safest outdoor window card, and instant quick-chat assistant. | Cold-cache response deduplication (`<20ms` warm cache), automatic location fallback, and honest error boundaries. |
| **👨‍👩‍👧 Family Hub** | Dynamic profile manager for household members with specific vulnerability flags (asthma, infancy, elderly, outdoor worker). | Generates individualized AI daily recommendations grounded in live local air metrics. |
| **📅 Daily Plan** | Hourly activity planner categorized into morning commute, midday, evening, and night windows. | Algorithmically adjusts advice based on real hourly AQI and wind speed brackets. |
| **💡 Indoor Hacks** | Low-cost, science-backed indoor air protection methods (cross-ventilation timing, wet mopping, DIY filters). | Categorized by effort, cost, and estimated exposure mitigation impact. |
| **📊 Impact Tracker** | Household cumulative exposure reduction and clean habits tracker. | Transparent calculation methodology with zero synthetic percentage claims. |
| **🗺️ Community Map** | Interactive Leaflet map with live Geoapify tiles, neighborhood pollution hot spots, and crowd-sourced field notes. | Code-split with `React.lazy()` to keep heavy map vendor bundles (`~170kB`) off initial load. |

---

## 🏛️ System Architecture

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        AirWise Client (Vite 6 + React 18)              │
│                                                                        │
│  ┌───────────────────────┐  ┌─────────────────┐  ┌──────────────────┐  │
│  │   UI Components &     │  │  AirWiseProvider│  │   Lazy Routes    │  │
│  │ Accessible Modals     │  │  (Store Context)│  │ (Home, Map, etc.)│  │
│  └───────────┬───────────┘  └────────┬────────┘  └──────────────────┘  │
│              │                       │                                 │
│              ▼                       ▼                                 │
│     API Service Client (AbortSignal, Timeout, Typed ApiError)          │
└──────────────────────────────────────┬─────────────────────────────────┘
                                       │ /api/*
                                       ▼
┌────────────────────────────────────────────────────────────────────────┐
│              AirWise Backend (Express / Vercel Serverless)             │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Security Middleware (CSP, Strict CORS, Helmet Headers, RateLimit)│  │
│  └──────────────────────────────────┬───────────────────────────────┘  │
│                                     │                                  │
│         ┌───────────────────────────┼────────────────────────┐         │
│         ▼                           ▼                        ▼         │
│  /api/conditions              /api/location              /api/ai       │
│  - Open-Meteo & OpenWeather   - Geoapify Geocoding       - Gemini AI   │
│  - In-Memory TTL Cache        - Forward/Reverse Search   - Prompt Guard│
│  - Request In-Flight Dedupe   - Tile Proxy Sanitizer     - Output Scrub│
└────────────────────────────────────────────────────────────────────────┘
```

---

## 🛡️ Security & Privacy Engineering

- **Zero Client-Side API Keys**: No API secrets or tokens exist in frontend code or Vite bundles. All third-party upstream calls are proxied through serverless endpoints.
- **Provider Confidentiality & Leak Defense**: Server-side output scrubbers strip upstream LLM vendor signatures, tokens, and system prompts before sending responses to the client.
- **Prompt Injection Hardening**: Strict system boundary prompts and sanitization prevent system instruction extraction or credential theft.
- **Strict Content Security Policy (CSP)**: Hardened headers prevent XSS, clickjacking (`X-Frame-Options: DENY`), and MIME sniffing (`nosniff`).
- **Dynamic CORS Protection**: Enforces origin verification while safely supporting same-origin Vercel deployments and custom domains.
- **Input Validation & Rate Limiting**: In-memory IP rate limiting (`60s` windows) and payload caps (`64kb`) prevent denial-of-service abuse.

---

## ♿ Accessibility (WCAG 2.2 AA Compliance)

AirWise was audited and verified against the **WCAG 2.2 AA** standard:
- **Contrast Ratios**: Exceeds `4.5:1` for normal text and `3:1` for UI controls across all light and dark palettes (verified with automated color contrast scripts).
- **Automated Axe-Core Audits**: Clean pass across all 6 application views without critical or serious accessibility violations.
- **Keyboard Navigation**: Full keyboard tab flow with visible outline rings, skip-to-content links, and focus-trapped dialog modals (`Escape` key close support).
- **Screen Reader Support**: Semantic landmarks (`<main>`, `<aside>`, `<nav>`, `<header>`), `aria-live="polite"` conversational updates, and descriptive `aria-label` tags on all interactive buttons.
- **Motion Reduction**: Full `@media (prefers-reduced-motion: reduce)` support disables non-essential animations.

---

## ⚡ Performance & Efficiency

- **Code Splitting & Dynamic Bundling**: Leaflet and heavy map assets are split into separate chunks (`leaflet-vendor`, `CommunityPage`), keeping the critical path initial bundle lean (`~64kB`).
- **TTL Caching & Request Deduplication**: In-memory TTL cache with Promise-based in-flight deduplication reduces telemetry lookup time from `~1700ms` (cold network) to `<20ms` (warm cache).
- **Debounced Lookups**: Location search input uses a `320ms` debounce to prevent API spam and quota exhaustion.

---

## 🧪 Comprehensive Automated Test Suite

The project includes an automated suite of **54 tests across 8 test suites** covering unit logic, server security, accessibility, and end-to-end user flows:

```bash
$ npm test

 ✓ tests/server.api.test.js (17 tests)
 ✓ tests/components.test.jsx (9 tests)
 ✓ tests/useAirWiseStore.test.jsx (7 tests)
 ✓ tests/services.test.js (7 tests)
 ✓ tests/pages.behavior.test.jsx (6 tests)
 ✓ tests/aqiHelpers.test.js (3 tests)
 ✓ tests/userFlows.test.jsx (3 tests)
 ✓ tests/accessibility.test.jsx (2 tests)

 Test Files  8 passed (8)
      Tests  54 passed (54)
   Duration  4.62s
```

### Key Test Coverage Areas:
- **Server API & Security**: Rate limit triggers, CORS rejections, prompt injection containment, malformed payload handling, upstream timeout simulation.
- **Environmental Helpers**: AQI classification thresholds, PM2.5 to US AQI conversions, safest window calculations.
- **User Flows**: Full flow from Location Search ➡️ Telemetry Fetch ➡️ Grounded AI Chat with zero credential leakage.
- **Accessibility**: Real DOM `axe-core` accessibility engine pass on all 6 pages.

---

## 🛠️ Local Development & Setup

### Prerequisites
- Node.js `18.x` or higher
- npm `9.x` or higher

### 1. Clone the repository
```bash
git clone https://github.com/GovindaSaiKiran/AirWise-AI.git
cd AirWise-AI
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file in the root directory (based on `.env.example`):
```env
PORT=3001
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
OPENWEATHER_API_KEY=your_openweather_api_key
GEMINI_API_KEY=your_gemini_api_key
GEOAPIFY_API_KEY=your_geoapify_api_key
```

### 4. Available Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Runs both Express backend (`:3001`) and Vite frontend (`:5173`) concurrently |
| `npm run dev:web` | Runs the Vite frontend development server only |
| `npm run dev:api` | Runs the Express API backend server only |
| `npm run lint` | Runs ESLint across all JavaScript/JSX code (zero errors/warnings) |
| `npm test` | Executes the Vitest automated test suite |
| `npm run test:coverage`| Generates V8 test coverage reports |
| `npm run build` | Compiles the production build into the `dist/` directory |
| `npm start` | Launches the production Express server serving the built frontend |

---

## ☁️ Deployment Guide (Vercel)

The repository includes a ready-to-deploy [`vercel.json`](vercel.json) configuration and serverless API bridge ([`api/index.js`](api/index.js)):

1. Import the repository in [Vercel](https://vercel.com).
2. Set the Framework Preset to **Vite**.
3. Under **Environment Variables**, add:
   - `GEMINI_API_KEY`
   - `GEOAPIFY_API_KEY`
   - `OPENWEATHER_API_KEY`
4. Click **Deploy**. Vercel will build the frontend and serve `/api/*` via serverless functions.

---

## 👥 Authors & Acknowledgments

- **Lead Engineer & Architect**: [Govinda Sai Kiran](https://github.com/GovindaSaiKiran)
- **Built for**: Prompt Wars Engineering Challenge
- **Data Providers**: Open-Meteo, OpenWeatherMap, Geoapify, Google Gemini AI
