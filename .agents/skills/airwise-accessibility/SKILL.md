---
name: airwise-accessibility
description: >-
  Comprehensive WCAG 2.1 AA accessibility audit, remediation, and verification workflow for the AirWise React + Vite web application. Use when auditing or improving keyboard navigation, ARIA semantics, screen reader support, color contrast, modal focus management, form labels, live regions, or interactive Leaflet map accessibility.
---

# AirWise Accessibility (WCAG 2.1 AA — 100% Compliance Runbook)

Use this skill to bring the AirWise React + Vite frontend (`src/`) to full WCAG 2.1 AA accessibility compliance without altering its visual identity.

## Non-Negotiable 100% Gates

Every item below must pass before marking accessibility complete:

1. **Zero unlabeled interactive controls**: Every `<button>`, `<a href>`, `<input>`, `<select>`, and custom clickable element has an accessible name (visible text, `<label htmlFor>`, `aria-label`, or `aria-labelledby`).
2. **Semantic landmarks & heading hierarchy**:
   - Exactly one `<h1>` per active page view; sequential `<h2>`/`<h3>` levels (never skip levels).
   - Landmarks present: `<header>`, `<nav aria-label="...">`, `<main id="main-content">`, and `<aside aria-label="...">` for the AirWise AI panel.
   - Skip-to-content link (`<a href="#main-content" className="skip-link">Skip to main content</a>`) visible on `:focus`.
3. **Keyboard-only operability**:
   - Every interactive feature (sidebar nav, location modal, family CRUD modal, hack/impact toggles, AI assistant chat, community pin mode, report filters) works with `Tab`, `Shift+Tab`, `Enter`, `Space`, and `Escape` without mouse input.
   - **No `<div onClick>` or `<span onClick>`** without `role="button"` + `tabIndex={0}` + `onKeyDown`—prefer native `<button type="button">` everywhere.
   - Zero `tabIndex > 0`.
4. **Visible focus indicators**: All focusable elements preserve `:focus-visible` outlines (`outline: 2px solid var(--brand-accent); outline-offset: 2px`)—never `outline: none` without a replacement ring.
5. **Accessible Modals (`Modal.jsx` & Location Picker)**:
   - `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to the modal title.
   - `Escape` key closes the modal.
   - Focus moves into the modal on open, traps `Tab`/`Shift+Tab` inside the modal, and restores focus to the trigger button on close.
6. **Live Regions for Dynamic Updates**:
   - AI Assistant message stream (`AiAssistantPanel.jsx`) and thinking state announce updates politely (`aria-live="polite"`, `aria-busy={isSending}`).
   - Form validation errors, API error banners, and location/save confirmations use `role="alert"` or `aria-live="assertive"`.
7. **Icons & Decorative SVGs**:
   - Purely decorative `lucide-react` icons inside labeled controls must carry `aria-hidden="true"`.
   - Status dots or color-only indicators (e.g., AQI severity, trend arrows) must always pair color with text or `aria-label`.
8. **Color Contrast (WCAG AA)**:
   - Normal text >= **4.5:1** contrast ratio; large text (>=18pt / 14pt bold) & UI borders/icons >= **3:1**.
   - Pay special attention to `--text-muted` (`#6e7b75`) on `--bg-canvas` (`#f6f5f0`) and `--bg-surface` (`#ffffff`), and warning/moderate badges (`--status-moderate` on `--status-moderate-bg`). Darken text tokens slightly if contrast falls below `4.5:1`.
9. **Leaflet Map Accessibility (`CommunityPage.jsx`)**:
   - Wrap the map region with clear `aria-label` instructions and provide a keyboard-accessible alternative to map pin placement (e.g., coordinate/zone selection or focused pin-mode announcement + keyboard zoom/pan support) plus accessible buttons inside markers/popups.
10. **Reduced Motion**: Respect `@media (prefers-reduced-motion: reduce)` in `src/index.css` so animations/smooth scrolls disable cleanly for motion-sensitive users.

---

## Step 1: Static A11y Code Audit

Run targeted searches across `src/` to catch common violations immediately:

```powershell
# Find clickable non-button elements
rg -n "<(div|span|li|p|article|section)[^>]*onClick" src/

# Find buttons without explicit type= or potentially missing accessible names
rg -n "<button(?![^>]*type=)" src/

# Find inputs/selects/textareas to verify associated labels or aria-label
rg -n "<(input|select|textarea)" src/

# Find outline: none in CSS
rg -n "outline:\s*(none|0)" src/

# Check prefers-reduced-motion support
rg -n "prefers-reduced-motion" src/
```

Inspect every match and read the surrounding component lines (`Modal.jsx`, `DashboardLayout.jsx`, `AiAssistantPanel.jsx`, `CommunityPage.jsx`, `FamilyPage.jsx`, `HackCard.jsx`, `FamilyPlanCard.jsx`).

---

## Step 2: Systematic Remediation Checklist

Apply fixes cleanly across `src/`:

1. **`index.html` & `src/index.css`**:
   - Ensure `<html lang="en">` and descriptive `<title>`.
   - Add `.skip-link` styles (offscreen until `:focus-visible`).
   - Add global `*:focus-visible` ring using `--brand-accent`.
   - Verify `--text-muted` meets >= 4.5:1 contrast on `#ffffff` and `#f6f5f0` (if `#6e7b75` is ~4.1:1 on `#f6f5f0`, adjust `--text-muted` to `#596660` which preserves the warm slate aesthetic while clearing 4.5:1).
   - Add `@media (prefers-reduced-motion: reduce)` rule disabling CSS transitions/animations.

2. **Landmarks & Navigation (`DashboardLayout.jsx`)**:
   - Sidebar `<nav aria-label="Primary navigation">` with `aria-current="page"` on active `<NavLink>`.
   - Mobile menu toggle button must have `aria-expanded={isOpen}`, `aria-controls`, and `aria-label`.
   - Main content wrapped in `<main id="main-content" tabIndex={-1}>`.
   - Right panel wrapped in `<aside aria-label="AirWise AI Assistant">`.
   - Location trigger button has a clear `aria-label` describing the currently selected city.

3. **Modals (`Modal.jsx` and location search dialog)**:
   - Implement focus trap (`Tab` wraps last -> first and `Shift+Tab` wraps first -> last), `Escape` handler, initial focus, and focus restoration via `useRef` to `document.activeElement` before opening.
   - Ensure `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`.
   - Search results list uses semantic `<button type="button">` items inside a `<ul>`/`<li>` or `role="listbox"` so arrow/tab keys work cleanly.

4. **Forms & Interactive Cards (`FamilyPage.jsx`, `CommunityPage.jsx`, `HackCard.jsx`, `FamilyPlanCard.jsx`, `AiAssistantPanel.jsx`)**:
   - Every `<input>`, `<select>`, `<textarea>` must have an explicit `<label htmlFor="...">` or `aria-label`.
   - Required fields use `aria-required="true"` and inline validation messages linked via `aria-describedby` + `role="alert"`.
   - Toggle pills (`.status-pill-btn`) use `aria-pressed={isActive}`.
   - Progress bars (`IndoorHacksPage.jsx`, `ImpactPage.jsx`) use `role="progressbar"`, `aria-valuenow`, `aria-valuemin={0}`, `aria-valuemax={100}`, and `aria-label`.
   - Chat input has an accessible label; chat log has `role="log"` and `aria-live="polite"`.

---

## Step 3: Automated Runtime Verification (axe-core / Browser Check)

Do not guess compliance—verify the live rendered DOM on `http://localhost:5173/`:

1. Verify `npm run build` succeeds with 0 warnings/errors.
2. Run an automated accessibility scan against the live pages (`/`, `/family`, `/daily-plan`, `/indoor-hacks`, `/impact`, `/community`) using Playwright + `@axe-core/playwright` (or inject `axe-core` in headless browser / browser subagent):
   - Assert **0 Critical** and **0 Serious** WCAG 2.1 AA violations across every route and open modal state (Location modal, Add Family Member modal, Community Report modal).
   - Verify keyboard-only `Tab` traversal reaches every interactive control without getting trapped (outside modals) and without hidden offscreen elements stealing focus.
3. Verify zero color-contrast failures in computed styles.

## Output Standard

Report exact files edited, contrast ratios adjusted, keyboard/ARIA behaviors verified per route, and the exact `axe-core` / build verification output observed.
