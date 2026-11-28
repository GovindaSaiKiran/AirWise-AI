---
name: airwise-problem-alignment
description: >-
  Audits and verifies complete alignment of AirWise against its core problem statement ("Your Family's Pollution Copilot"): real live AQI/weather/dispersion data, zero mock/fake/placeholder data, genuine personalized AI reasoning without provider leaks, working location search and interactive map, and full user flows across all 6 pages. Use before final submission.
---

# AirWise Problem Statement Alignment (100% Product Fidelity Runbook)

Use this skill to verify that **every pixel, data flow, and AI interaction** in AirWise fulfills the exact mission:

> **Real Air Conditions + Real Weather + User/Family Context -> AI Reasoning -> Personalized Action -> Explained Impact**

## Non-Negotiable 100% Gates

1. **Zero Mock, Fake, or Simulated Data**:
   - Zero hardcoded AQI numbers (no `168`, `82`, `126`), fake weather numbers, fake demo family members, fake community incident reports, or fake CO2/money savings figures.
   - Zero silent fallback to fake data when an API fails—display clear, honest loading, empty, or error states with a retry control.
   - When the user has added **0 family members**, `HomePage` and `FamilyPage` clearly prompt the user to add real family profiles rather than inventing sample members.
   - When **0 community reports** exist locally, show an honest empty state inviting the user to drop a pin / submit a report, alongside real sensor/zone telemetry.
2. **Real Live Environmental & Location Loop**:
   - Location search (`DashboardLayout.jsx` -> `locationService.js` -> `/api/geocode`) passes the exact user query, handles city-level queries (`Delhi`, `Hyderabad`, `Mumbai`, `London`, `New York`) without returning irrelevant POI shops in unrelated cities, and supports browser geolocation + reverse geocoding.
   - `airQualityService.js` & `weatherService.js` fetch live coordinates and compute real AQI, PM2.5, PM10, temperature, humidity, wind speed, dispersion conditions, and the **Best Outdoor Window** from live hourly forecasts.
3. **Genuine Context-Aware AI Reasoning (Zero Pre-Coded Replies)**:
   - `AiAssistantPanel.jsx` sends the user's real question + conversation history + live environmental snapshot + real family profiles to `/api/ai/chat`.
   - Zero keyword `if/switch` canned response generators or random template arrays anywhere in `src/` or `server/`.
   - **Zero Provider Exposure**: Client UI, error messages, status pills, and chat replies never mention `Gemini`, `Google`, `OpenAI`, `Groq`, `Qwen`, or raw model IDs—branded strictly as **AirWise AI**.
4. **End-to-End Family Personalization (`FamilyPage` -> `DailyPlanPage` -> `HomePage`)**:
   - Family CRUD (add/edit/delete members with age group, respiratory/health sensitivities, commute/outdoor routine) persists in `localStorage` and dynamically drives AI-generated family plans (`/api/family-plan`).
   - `DailyPlanPage` translates live hourly pollution & dispersion data + family schedules into actionable time-slotted guidance (avoid peak inversion windows, target safe windows).
5. **Actionable Mitigation & Explained Impact (`IndoorHacksPage`, `ImpactPage`, `CommunityPage`)**:
   - `IndoorHacksPage`: Practical low-cost indoor air quality hacks with persistent completion state and real qualitative reasoning (*why* it lowers indoor PM2.5).
   - `ImpactPage`: Actionable routine swaps with persistent progress tracking and honest qualitative/contextual impact explanations (never fabricated emission metrics).
   - `CommunityPage`: Working interactive Leaflet map centered on the active city, crisp tile rendering, zone risk overlays, click-to-pin coordinate capture, and live user report submission.
6. **Preserved Visual Identity**:
   - Warm paper canvas (`#f6f5f0`), deep forest teal (`#134e4a` / `#0f766e`), high-clarity severity colors, clean typography (`Plus Jakarta Sans` + `Inter`), sticky navigation & AI panel, smooth responsive behavior across desktop and mobile.

---

## Step 1: Mock-Data & Provider-Leakage Audit

Run strict pattern checks across `src/` and `server/`:

```powershell
# 1. Search for mock/fake/demo/placeholder remnants
rg -in "mock|dummy|fake|sample|placeholder|predefined|168|82.*126" src/ server/

# 2. Search for LLM provider/model names exposed in frontend UI
rg -in "gemini|openai|groq|qwen|anthropic|claude|gpt-|llama|gemma" src/

# 3. Search for hardcoded fallback city names in frontend logic (allowed only in optional UI hint text if appropriate, never as forced default query)
rg -in "hyderabad|delhi" src/
```

Inspect every match manually:
- Confirm `src/data/` contains only structural reference metadata (e.g., indoor hack checklists, routine swap catalogs, icon identifiers)—never fabricated user profiles, fake community reports, or static AQI readings.
- Confirm `src/` contains **zero** mentions of `Gemini` or other LLM providers (they belong strictly in `server/index.js` behind `/api/ai/*`).

---

## Step 2: Live End-to-End Functional Walkthrough

Start/verify the running full-stack app (`npm run dev` on `:3001` API + `:5173` Web) and verify every user journey in a real headless browser (or browser subagent):

1. **Location Search Flow**:
   - Open Location Picker -> type `Delhi` -> verify results are genuinely Delhi city/region matches (not unrelated city shops).
   - Select `Delhi` -> verify `AqiOverviewCard`, `ConditionsCard`, `BestWindowCard`, `DailyPlanPage` hourly chart/timeline, and `CommunityPage` map all update to Delhi's live coordinates and telemetry.
   - Repeat with a second city (e.g. `London` or `Mumbai`) to confirm dynamic updates.
2. **Family Personalization Flow**:
   - Start with clean `localStorage` -> confirm empty state (zero mock people).
   - Add a real family member (e.g., child with asthma or senior with morning walk) -> confirm dynamic personalized plan generates via `/api/family-plan` referencing live AQI and that member's context.
3. **AI Copilot Context Flow**:
   - Ask `"Can I go for an outdoor run at 6 PM today?"` in `AiAssistantPanel` -> verify response references the **actual active city, current AQI/PM2.5/wind, best window, and added family member**, with markdown formatting and zero provider names.
4. **Community Map Flow**:
   - Navigate to `/community` -> confirm Leaflet map renders tiles cleanly without gray clipped blocks, click map to drop a pin, submit a smoke/dust report, and confirm it persists in the feed and map markers.
5. **Indoor Hacks & Impact Flow**:
   - Toggle an indoor hack and a sustainable swap -> reload page -> confirm state persists in `localStorage` and progress bars update accurately.

---

## Step 3: Submission Readiness Report

Produce a concise verification matrix mapping each requirement from the problem statement to observed evidence:
- Exact grep results (`0` mock data matches, `0` frontend provider leaks)
- Exact live API checks (`/api/conditions`, `/api/geocode`, `/api/ai/chat`, `/api/family-plan`)
- Exact routes and flows verified in browser without console/network errors.
