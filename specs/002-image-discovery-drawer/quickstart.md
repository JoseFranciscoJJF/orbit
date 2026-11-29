# Quickstart: Image Discovery & Detail Drawer

Validation scenarios proving the feature works end-to-end, once implemented. Mirrors the "verify live in browser, not just unit tests" method already established in this project (`001-ui-ux-optimization`'s audit method, `SESSION-011`'s Search browser verification).

## Prerequisites

- `worker/.dev.vars` with a valid `NASA_API_KEY` (unchanged — NEO still needs it; the new `/images` route does not).
- `cd Orbit/worker && npm run dev` (Worker on `localhost:8787`).
- `cd Orbit && ng serve` (Angular on whatever port `ng serve` picks — CORS already accepts any `localhost:*`, per `SESSION-011` finding).

## Scenario 1 — Detail Drawer on the daily Astronomy image (User Story 1)

1. Open `/astronomy`.
2. Click the daily image.
3. **Expect**: a panel opens in place (no URL change, no full navigation) showing image, title, explanation, and either a "Download" or "View source/credit" action (never both).
4. Press `Escape`.
5. **Expect**: panel closes, page is exactly as before (same scroll position), focus is back on the image.
6. Tab to the image with keyboard only, press `Enter`/`Space` to open, `Tab` repeatedly.
7. **Expect**: focus never leaves the open panel until it's closed.

## Scenario 2 — Topic exploration with "see more" (User Story 2)

1. Open `/explore`.
2. Select a topic, e.g. "Mars".
3. **Expect**: a grid of real Mars-relevant images appears (no NASA conference-room/portrait noise dominating the set — spot-check a handful).
4. Click "see more" repeatedly (≥5 times).
5. **Expect**: each click shows a different set of images; no image repeats within the session until the pool is demonstrably exhausted (per `SC-002`, at least 20 distinct images should be reachable before any repeat).
6. Keep clicking "see more" until exhaustion.
7. **Expect**: a clear "no more images for now" message — never a silent repeat, never a thrown error visible to the user.
8. Click any image in the grid.
9. **Expect**: same Detail Drawer from Scenario 1 opens, showing that image's own title/explanation and — since Discovered Images never claim public-domain status (research.md §5) — always a "View source/credit" action, never "Download".

## Scenario 3 — Copyright gate correctness (User Story 3)

1. From Scenario 1, find (or temporarily force, during manual testing) one Astronomy date whose APOD response has an empty `copyright`/`credit` field, and one with a named photographer.
2. **Expect**: empty copyright → direct "Download" action; named photographer → "View source/credit" only, linking out, never a direct file download.

## Scenario 4 — Search shows images (User Story 4)

1. Open `/search`, pick a date known to have a real APOD image.
2. Submit.
3. **Expect**: the Astronomy result renders as a clickable image thumbnail (not the old text-only card), and the NEO result is unchanged (still a text/link card — NEO explicitly out of scope).
4. Click the Astronomy thumbnail.
5. **Expect**: the same Detail Drawer opens, same content guarantees as Scenario 1.

## Scenario 5 — Mobile presentation (FR-016)

1. Resize/emulate to a mobile viewport (<`$breakpoint-md`, e.g. 390px, matching this project's existing mobile-first testing convention).
2. Repeat Scenario 1 step 2 (open the Drawer).
3. **Expect**: the panel rises from the bottom edge as a bottom sheet, not a full-screen modal and not a desktop-style side panel; the page behind it remains partially visible/dimmed.

## Out of scope for this quickstart

- NEO gaining images/a drawer — explicitly out of scope (spec Assumptions).
- Any production deploy/CI validation — covered separately by Fase 8, unrelated to this feature.
