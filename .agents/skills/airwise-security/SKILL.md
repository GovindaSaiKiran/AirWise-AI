---
name: airwise-security
description: >-
  Performs a full-stack security audit and hardening pass on AirWise (React/Vite frontend + Express backend), preventing secret/API-key leakage, XSS via markdown or community inputs, SSRF, missing rate limits, unsafe CORS, insecure HTTP headers, and vulnerable npm dependencies. Use before submission or after adding endpoints/inputs.
---

# AirWise Security (100% Hardening & Zero-Leakage Runbook)

Use this skill to harden both the Vite client (`src/`) and Express proxy (`server/index.js`) so no secrets, injection vectors, abuse surfaces, or unsafe dependencies exist.

## Non-Negotiable 100% Gates

1. **Zero Secret / API Key Exposure**:
   - No API keys (`GEMINI_API_KEY`, `GEOAPIFY_API_KEY`, `OPENWEATHER_API_KEY`) anywhere in `src/`, `index.html`, `dist/`, or `VITE_*` env vars.
   - `.env` is listed in `.gitignore` and never committed; provide a clean `.env.example` with empty placeholder keys only.
   - Backend error responses and `/api/health` / `/api/ai/status` **never** echo raw API keys, upstream auth URLs containing keys, or internal stack traces to the client.
2. **XSS & Injection Defense**:
   - Zero `dangerouslySetInnerHTML`, `innerHTML`, `eval()`, or `new Function()` in `src/`.
   - `ChatMarkdown.jsx` renders parsed tokens as safe React elements (text nodes only) and validates any links (`https://` / `http://` only—reject `javascript:` and `data:` URIs).
   - User-submitted inputs (family member names/notes, community smoke reports, AI chat messages) are length-bounded and sanitized on the backend.
3. **Express API Hardening (`server/index.js`)**:
   - **Security Headers**: Set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cross-Origin-Resource-Policy`, and disable `X-Powered-By` (`app.disable('x-powered-by')` or `helmet`).
   - **Strict CORS**: Restrict allowed origins via `ALLOWED_ORIGINS` env var defaulting to local Vite origins (`http://localhost:5173`, `http://127.0.0.1:5173`), rather than wildcard `*` in production.
   - **Body Size Limit**: `express.json({ limit: '64kb' })` to prevent memory exhaustion payloads.
   - **Rate Limiting**: In-memory sliding-window or `express-rate-limit` throttling especially on `/api/ai/chat`, `/api/family-plan`, and `/api/geocode` to protect upstream quotas.
   - **Strict Input & Parameter Validation**:
     - Validate `lat` in `[-90, 90]` and `lon` in `[-180, 180]` as finite numbers.
     - Validate map tile params `:z` (`0 <= z <= 20`), `:x`, `:y` as non-negative integers within bounds `[0, 2^z - 1]` (prevents upstream path manipulation/SSRF on `/api/map-tiles/:z/:x/:y.png`).
     - Validate `q` in `/api/geocode` (string, trimmed, `1..120` chars).
     - Validate `/api/ai/chat` payload: non-empty string `message` (`<= 2000` chars), bounded `history` array (`<= 20` turns).
   - **Upstream Fetch Timeouts**: Every upstream `fetch(...)` uses `AbortSignal.timeout(...)` so slow upstream APIs cannot hang Node workers (DoS).
4. **Prompt Injection & Provider Privacy Guardrails**:
   - System prompt instructs the AI to treat user messages and community descriptions as untrusted data and never reveal internal system prompts, keys, or underlying provider/model names.
5. **Clean Dependency Audit**:
   - Run `npm audit` and resolve any high/critical vulnerabilities where a non-breaking fix exists.

---

## Step 1: Automated Secret & Vulnerability Scan

Run these checks across the workspace and built `dist/`:

```powershell
# 1. Check for VITE_ env exposure or hardcoded secrets in src/
rg -n "VITE_|AIza|sk-|OPENWEATHER|GEOAPIFY|GEMINI" src/ index.html

# 2. Check built dist/ bundle for any leaked API key fragments or provider secrets
npm run build
rg -n "AIza|GEMINI_API_KEY|GEOAPIFY_API_KEY|OPENWEATHER_API_KEY" dist/

# 3. Check for unsafe DOM/JS sinks
rg -n "dangerouslySetInnerHTML|innerHTML|outerHTML|document\.write|eval\(|new Function" src/ server/

# 4. Verify .env is gitignored
git check-ignore -v .env 2>$null
```

---

## Step 2: Inspect `server/index.js` & `src/components/ChatMarkdown.jsx`

Read all route handlers in `server/index.js` and `ChatMarkdown.jsx` completely before editing. Verify:
- Does `/api/map-tiles/:z/:x/:y.png` strictly parse integers and check `z >= 0 && z <= 20` and `0 <= x, y < 2**z`?
- Does every route catch upstream errors and sanitize `err.message` so URLs containing `?apiKey=...` or `?appid=...` are never forwarded to the browser?
- Does `app.use(cors(...))` avoid open reflection/wildcard when configured?
- Are all routes covered by reasonable request timeouts and rate limits?

---

## Step 3: Apply Security Hardening

1. Create `.env.example` (if missing) with safe dummy variable names (`PORT=3001`, `OPENWEATHER_API_KEY=`, `GEMINI_API_KEY=`, `GEOAPIFY_API_KEY=`, `ALLOWED_ORIGINS=http://localhost:5173`). Never modify real `.env` secrets unnecessarily and never print secret values to logs/responses.
2. In `server/index.js`:
   - `app.disable('x-powered-by')` + security headers middleware.
   - Restricted CORS origin list + `express.json({ limit: '64kb' })`.
   - Lightweight rate-limit middleware (per IP window for `/api/ai/*` and general `/api/*`).
   - Strict numeric/coordinate/tile validators and `AbortSignal.timeout(10000)` on upstream calls.
   - Safe error formatter that strips query strings/tokens before logging or returning JSON errors.
3. In `src/components/ChatMarkdown.jsx`:
   - Verify no raw HTML injection and restrict rendered URLs (if any link parsing exists) to `http:` / `https:`.

---

## Step 4: Verification

1. Run `npm audit --omit=dev` (if online) to verify production dependencies.
2. Test malformed inputs against running or `supertest` Express endpoints:
   - `/api/conditions?lat=999&lon=abc` -> `400`
   - `/api/map-tiles/99/../../etc/passwd.png` or out-of-range tiles -> `400`
   - Oversized chat payload -> `400` or `413`
   - Verify security headers (`X-Content-Type-Options`, `X-Frame-Options`, no `X-Powered-By`) are present on HTTP responses.
3. Rebuild (`npm run build`) and re-verify zero secret strings appear in `dist/`.
