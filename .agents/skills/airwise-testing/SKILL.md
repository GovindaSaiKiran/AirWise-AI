---
name: airwise-testing
description: >-
  Builds and runs a comprehensive automated test suite (Vitest, React Testing Library, Supertest) for AirWise covering unit logic, frontend service adapters, React state store, UI components, and Express API integration contracts without relying on fake UI data. Use when creating, expanding, or verifying tests before submission.
---

# AirWise Testing (100% Automated Verification Runbook)

Use this skill to establish and verify thorough unit, component, hook, and API integration tests across `src/` and `server/`. Tests must verify **real logic, real edge cases, and real API failure handling**—never tautological assertions.

## Non-Negotiable 100% Gates

1. **Full Test Pyramid Present**:
   - **Unit Tests**: AQI US-EPA breakpoint calculation (`pm25ToUsAqi`), severity classification, dispersion/best-window derivation, markdown parser (`ChatMarkdown.jsx`), and helper utilities.
   - **Service Layer Tests (`src/services/*.js`)**: Request construction, query parameter encoding (e.g., forward geocoding for `delhi` vs `london` never leaks stale/default cities), `AbortController` cancellation, normalization, and typed `ApiError` throwing on HTTP errors/timeouts.
   - **State & Store Tests (`src/hooks/useAirWiseStore.jsx`)**: Initial empty family state (no mock defaults), CRUD operations (add/edit/delete family member) persisted to `localStorage`, hack/impact toggles, community report submission, and AI context assembly.
   - **Component Tests (`src/components/*.jsx`, `src/pages/*.jsx`)**: Loading states, error/empty states (no fake fallback numbers rendered when API fails), modal keyboard/close behavior, and strict check that **no LLM provider names** (`Gemini`, `OpenAI`, `Google`, `Groq`) render in any UI component.
   - **Backend API Contract Tests (`server/index.js`)**: Express route testing via `supertest` (with external `fetch` stubbed in test isolation) verifying `/api/health`, `/api/conditions` validation & fallback, `/api/geocode` city relevance filtering, `/api/ai/chat` prompt hygiene & error handling, and `/api/family-plan`.
2. **All Tests Passing & Determinism**:
   - `npm test` runs deterministically with zero flaky timers, zero network dependencies during unit tests, and **100% passing assertions** after final edits.
3. **Meaningful Coverage**:
   - High branch and statement coverage (`>= 85%` on `src/services/`, `src/utils/`, `src/hooks/`, and backend validation/calculation modules).

---

## Step 1: Inspect Existing Test Setup & Dependencies

Check `package.json` for `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`, and `supertest`.

If not installed:
1. Install devDependencies:
   `vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom supertest @vitest/coverage-v8`
2. Configure `vite.config.js` (or `vitest.config.js`) with:
   - `environment: 'jsdom'` for frontend tests (or `environmentMatchGlobs: [['server/**', 'node']]` so Express tests run in pure Node!).
   - `setupFiles: './src/test/setup.js'` importing `@testing-library/jest-dom/vitest`.
3. Add scripts to `package.json`:
   - `"test": "vitest run"`
   - `"test:watch": "vitest"`
   - `"test:coverage": "vitest run --coverage"`

---

## Step 2: Refactor for Testability (If Needed)

Before writing brittle tests against `server/index.js`:
- Ensure `server/index.js` exports `app` (and helper functions like `pm25ToUsAqi`, `classifyAqi`) and only calls `app.listen(...)` when executed directly (e.g., checking `process.argv[1]` vs module import or `NODE_ENV !== 'test'`), so `supertest(app)` can test Express routes cleanly without binding port `3001`.
- Ensure Leaflet components in `CommunityPage.jsx` can be tested cleanly in `jsdom` (mock `react-leaflet`/`leaflet` cleanly inside component tests while asserting real coordinates, markers, and form submissions).

---

## Step 3: Critical Test Cases to Author

Create structured test files next to modules or under `tests/` / `src/__tests__/`:

1. **`tests/aqiHelpers.test.js`**:
   - Boundary values for `pm25ToUsAqi` (`0`, `12.0`, `12.1`, `35.4`, `55.5`, `150.5`, `250.5`, `500+`, negative/NaN safety).
   - Severity status mapping (`Good`, `Moderate`, `Sensitive Groups`, `Unhealthy`, `Very Unhealthy`).
2. **`tests/services.test.js`**:
   - `locationService.searchLocations('delhi', signal)`: asserts exact encoded query passed to `/api/geocode?q=delhi`, passes `signal`, rejects empty queries cleanly.
   - `airQualityService.getAirQuality(lat, lon)` & `weatherService.getWeather(lat, lon)`: verifies normalized output and verifies `ApiError` is thrown (never silently replaced with fake numbers) on `500`/`502`/network failure.
   - `aiService.sendMessage(...)`: verifies payload shape (`message`, `history`, `context`) and error propagation.
3. **`tests/useAirWiseStore.test.jsx`**:
   - Empty `localStorage` starts with `0` family members and `0` community reports (proves zero mock seed data).
   - Adding, updating, and deleting a family member updates state and `localStorage`.
   - Toggling indoor hacks and sustainable swaps persists cleanly.
4. **`tests/components.test.jsx`**:
   - `AqiOverviewCard`: renders loading skeleton, renders error alert on error (no fake `168`), renders real metrics when loaded.
   - `AiAssistantPanel`: renders "AirWise AI" branding; asserts text matching `/gemini|openai|groq|anthropic/i` is **not** in DOM; verifies user message submission triggers `sendMessage` and displays dynamic reply via `ChatMarkdown`.
   - `Modal`: renders dialog semantics, closes on `Escape` and close button click.
5. **`tests/server.api.test.js` (Supertest)**:
   - `GET /api/health`: returns `200` and status payload without exposing any secret keys.
   - `GET /api/conditions` without valid `lat`/`lon`: returns `400` validation error.
   - `GET /api/conditions?lat=28.61&lon=77.20`: returns normalized real-structure response from mocked upstream Open-Meteo/OpenWeather without returning hardcoded placeholder values.
   - `GET /api/geocode?q=delhi`: verifies irrelevant POI results are filtered out and valid city results are returned.
   - `POST /api/ai/chat` with empty message: returns `400`; with valid message: returns `{ reply }` without leaking raw API keys or stack traces.

---

## Step 4: Verification

Run the full suite and coverage report after final edits:

```powershell
npm test
npm run test:coverage
```

Confirm:
- Every test suite and test case passes (`0 failed`, `0 skipped`).
- `npm run build` still passes after test setup edits.
