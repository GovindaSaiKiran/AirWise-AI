---
name: airwise-code-quality
description: >-
  Enforces senior-level code quality, clean React + Express architecture, ESLint static analysis, dead-code elimination, service-boundary purity, and maintainability standards across the AirWise codebase. Use before submission or after major edits to reach zero lint warnings, zero dead files/exports, and clean separation of concerns.
---

# AirWise Code Quality (100% Engineering Excellence Runbook)

Use this skill to audit and refactor `src/` and `server/` so the entire AirWise repository passes senior engineering review with zero lint issues, zero dead code, zero duplicated logic, and strict architectural boundaries.

## Non-Negotiable 100% Gates

1. **Zero Static Analysis Errors or Warnings**: ESLint (with React, React Hooks, and JSX rules) runs clean (`0 errors, 0 warnings`) across both `src/` and `server/`.
2. **Strict Service Boundary**:
   - React components (`src/components/`, `src/pages/`, `src/layouts/`) **never** call `fetch()` directly or embed raw API URLs/keys.
   - All network calls flow through `src/services/api.js` -> domain services (`airQualityService.js`, `weatherService.js`, `locationService.js`, `communityService.js`, `aiService.js`).
3. **Zero Dead Code & Unused Artifacts**:
   - No unused files, orphaned helper functions, dead CSS classes, unused imports, or commented-out blocks left in `src/` or `server/`.
   - Inspect `src/data/` files (`airQuality.js`, `community.js`, `family.js`, `impact.js`, `recommendations.js`): remove any unreferenced mock exports or legacy constants while preserving valid static definitions (e.g., actionable hack catalogs/icons if referenced, never fake user/AQI data).
4. **Zero Logic Duplication**:
   - Shared helpers (AQI classification, coordinate formatting, error normalization, status mapping) live in one canonical place (`src/utils/aqiHelpers.js` or backend helpers), never copy-pasted across components.
5. **React Best Practices & Hook Purity**:
   - Complete `useEffect` dependency arrays (zero disabled `eslint-disable-next-line react-hooks/exhaustive-deps` hacks unless mathematically justified and documented).
   - All async effects cancel stale in-flight requests cleanly via `AbortController` or mounted-flag cleanup to prevent race conditions and state updates on unmounted components.
   - Keys in `.map()` lists are stable domain IDs (never raw array indices when items can be added/removed/reordered).
6. **Clean Error Handling & Production Hygiene**:
   - Zero silent empty `catch {}` blocks; every error propagates a clear user-facing fallback message or structured `ApiError`.
   - Zero stray `console.log` debugging statements in `src/` (structured `console.error`/`console.warn` allowed only for real failure diagnostics).
   - Consistent formatting across all JS/JSX/CSS files.

---

## Step 1: Codebase Inventory & Smell Scan

Run automated scans across `src/` and `server/` first:

```powershell
# 1. Check for direct fetch() calls outside src/services/
rg -n "\bfetch\(" src/ -g "!src/services/**"

# 2. Check for stray console.log statements
rg -n "console\.log\(" src/ server/

# 3. Check for empty catch blocks or TODO/FIXME leftovers
rg -n "catch\s*\([^)]*\)\s*\{\s*\}" src/ server/
rg -n "TODO|FIXME|XXX|HACK" src/ server/

# 4. Inspect src/data/ exports and check where each is imported
rg -n "from ['\"].*data/" src/
```

Also inspect every file in `src/data/`, `src/utils/`, `src/hooks/`, and `server/index.js` to detect:
- Functions longer than ~60 lines with deep nesting (extract well-named pure helpers with early returns).
- Duplicate conditional formatting/color mapping across `AqiOverviewCard.jsx`, `BestWindowCard.jsx`, `DailyPlanPage.jsx`, `CommunityPage.jsx`, etc.
- Unused imports, unused props, or unused CSS selectors in `src/index.css`.

---

## Step 2: Static Linting & Formatting Setup

Check if ESLint is configured in `package.json`:

1. If ESLint is missing, install `eslint`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, and `globals` as `devDependencies` (note Windows rule: check sandbox behavior or `BypassSandbox` if npm registry requires network).
2. Add a strict `eslint.config.js` covering:
   - Browser globals for `src/**` (`ecmaVersion: 'latest'`, JSX enabled, `react-hooks/recommended`).
   - Node globals for `server/**`.
   - Rules: `no-unused-vars: ['error', { argsIgnorePattern: '^_' }]`, `no-console: ['warn', { allow: ['warn', 'error'] }]`, `eqeqeq: ['error', 'always']`, `prefer-const: 'error'`, `react-hooks/rules-of-hooks: 'error'`, `react-hooks/exhaustive-deps: 'error'`.
3. Add `"lint": "eslint ."` to `package.json` scripts.

---

## Step 3: Targeted Refactoring Protocol

When refactoring any violation:

1. **Preserve UI & Contracts**: Never break exported component names, route paths, CSS design tokens, or API response shapes.
2. **Modularize Backend (`server/index.js`)**: If `server/index.js` grows monolithic (>400 lines), keep routes crystal clear by grouping/extracting pure validation, AQI math, and upstream fetch adapters into cohesive `server/` modules (`server/utils/aqi.js`, `server/services/weatherClient.js`, etc.)—while keeping `node server/index.js` as the single entrypoint.
3. **Add Concise JSDoc/Docstrings**: Document exported service functions (`getAirQuality`, `searchLocations`, `sendMessage`, etc.) with expected params and return shapes. Comment the non-obvious *why*, not the *what*.

---

## Step 4: Verification

Run after all edits:

```powershell
npm run lint
npm run build
```

Both commands must exit with code `0`, zero ESLint errors/warnings, and a clean Vite production bundle.
