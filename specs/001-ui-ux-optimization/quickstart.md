# Quickstart: Validating UI/UX Optimization & Visual Scalability

Prerequisites: same local setup used for the original audit (`specs/001-ui-ux-optimization/spec.md` Audit method & evidence).

## Setup

```powershell
cd Orbit\worker
npm run dev        # BFF, http://localhost:8787 — wait for "Ready on http://127.0.0.1:8787"
```

```powershell
cd Orbit
npm start           # Angular dev server, http://localhost:4200
```

Verify both before testing: `curl http://localhost:8787/apod` → 200 (or a known error shape if NASA's upstream is still degraded — see spec's live incident note); `curl http://localhost:4200/` → 302/200.

## Scenario 1 — Desktop space usage (User Story 1, SC-001/SC-002)

1. Open `/astronomy`, `/about`, `/search`, `/near-earth-objects` at 1440×900.
2. Expected: content region visibly wider than the pre-feature ~900px/~620px fixed columns; `/near-earth-objects` shows ≥3 columns of cards, not a single stretched column.
3. Resize to 820×1180 (tablet): `/near-earth-objects` shows ≥2 columns; layout structure visibly differs from both mobile and desktop (not just a width stretch of the same structure).

## Scenario 2 — Hero image scale (User Story 2a, independent test)

1. Load a date with a known-good real photo (if NASA's APOD API has recovered from the incident noted in the spec; otherwise use the historical screenshot `astronomy-working.png` at the repo root as the visual reference for "what a real photo should look like" and verify the *container* sizing logic independent of actual image content).
2. At 1440×900, measure rendered image height — expect roughly 60–70% of viewport height, not a small fixed square.

## Scenario 3 — Image-quality gate (User Story 2b, SC-005)

Simulate a low-resolution response without depending on NASA's current incident (which may resolve before this is tested):

```js
// Playwright route interception, or browser devtools equivalent
await page.route('**/apod**', route => route.fulfill({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify({
    date: '2026-01-01', title: 'Test', explanation: 'Test',
    url: 'https://via.placeholder.com/100x80', media_type: 'image', service_version: 'v1'
  })
}));
await page.goto('http://localhost:4200/astronomy/2026-01-01');
```

Expected: the placeholder image is never shown — a Fallback Imagery Set image renders instead, with a visible disclosure caption. No console error about a broken `<img>`.

## Scenario 4 — Total provider failure (User Story 2b extended, FR-012/FR-013)

```js
await page.route('**/apod**', route => route.fulfill({ status: 503, body: '{}' }));
await page.goto('http://localhost:4200/astronomy');
```

Expected: a Fallback Imagery Set image renders as the dominant visual; a compact (not full-page) error indicator with a working retry control is also visible, never fully hidden.

## Scenario 5 — Mobile header & nav (User Story 3, SC-004)

1. Resize to 390×844.
2. Expected: language switcher sits in the same row as navigation (no orphaned second line); a visible fade/affordance hints that the nav scrolls; every nav item (including "Sobre") is reachable by scrolling the nav, not hidden with zero indication.
3. On `/near-earth-objects`, the week-range label must not wrap past two lines or overlap the prev/next controls.

## Scenario 6 — Contrast & locale (User Story 4, SC-003)

1. Inspect computed `color` of a `.orbit-neo-card dt` element against page background; compute WCAG contrast ratio (same formula used in the original audit) — expect ≥4.5:1.
2. On `/search`, focus the date input; expect a PT-consistent date display, not `MM/DD/YYYY`.

## Scenario 7 — Performance guard (FR-011, SC-006)

Run Lighthouse (or `web-vitals` logging) against `/astronomy` and `/near-earth-objects` before and after implementation; compare LCP and CLS. Expected: no regression in either metric.

## Done criteria

All seven scenarios pass without manual workarounds; no new console errors introduced; existing 98 unit tests + Playwright E2E suite still pass (extended with new tests for the scenarios above, per `/speckit-tasks`).
