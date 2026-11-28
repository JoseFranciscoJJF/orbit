# Tasks: UI/UX Optimization & Visual Scalability

**Input**: Design documents from `specs/001-ui-ux-optimization/` (spec.md, plan.md, research.md, data-model.md, contracts/, quickstart.md)

**Tests**: included — consistent with this project's established norm (every prior phase shipped with unit + Playwright E2E coverage, verified before marking work done; see `docs/orbit-context.md` SESSION-007–011).

**Organization**: by user story (spec.md priorities: US1/US2 = P1, US3 = P2, US4 = P3). All file paths are relative to `Orbit/`.

---

## Phase 1: Setup

- [X] T001 Verify local dev environment is up: `cd worker && npm run dev` (port 8787), `cd .. && npm start` (port 4200) — per `quickstart.md` Setup. Confirm both respond before starting any story. **Done**: both confirmed 200/302; NASA APOD also confirmed recovered from the earlier global degradation.
- [X] T002 [P] Source and compress 5–10 NASA/public-domain space images (WebP, target <300KB each) into `public/images/fallback/` — per `research.md` §6 / `data-model.md` FallbackImageEntry. **Done**: 5 real public-domain NASA Image Library photos (carina-nebula-jwst, eagle-nebula-pillars, andromeda-galaxy, jupiter-great-red-spot, crab-nebula), 178–529KB JPG, all ≥1787×1111px. No WebP conversion (no image tool available in this environment without adding a dependency) — plain JPG satisfies FR-012 without violating the zero-new-dependency constraint.

**Checkpoint**: dev environment running, fallback image assets on disk.

---

## Phase 2: Foundational

**Purpose**: the one piece of prep shared across stories — standardizing on the project's existing (but currently unused) breakpoint tokens so every story's CSS reads from the same source of truth instead of re-hardcoding pixel literals.

- [X] T003 Replace hardcoded `max-width: 639px` media-query literals with `$breakpoint-sm` (already defined in `src/styles/_tokens.scss`) in `src/app/shell/header/header.scss`, `src/app/shell/navigation/navigation.scss`, and `src/app/features/astronomy/ui/observation-detail/observation-detail.ts` — per `research.md` §1. **Done** — required adding `stylePreprocessorOptions.includePaths: ["src/styles"]` to `angular.json` (not previously wired; this is *why* the tokens were unused everywhere) and restarting `ng serve` (angular.json changes aren't hot-reloaded). Bundled T022/T023 into the same edit since they touch the same two files — see below.

**Checkpoint**: breakpoint tokens are the single source of truth; user story work can begin.

---

## Phase 3: User Story 1 - Desktop viewport is used proportionally to its size (Priority: P1) 🎯 MVP

**Goal**: every page uses desktop width proportionally; `/near-earth-objects` becomes a real responsive grid instead of a single stretched column at every width.

**Independent Test**: open all four routes at 1440px and 820px; content width grows past the old fixed columns, and `/near-earth-objects` shows ≥3 columns at 1440px / ≥2 at 820px (`spec.md` SC-001/SC-002).

### Implementation for User Story 1

- [X] T004 [US1] Replace the `orbit-stack` wrapping the `@for` card loop with a new `.orbit-neo-grid` class (`display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: var(--space-4);`) in `src/app/features/near-earth-objects/pages/near-earth-objects-page/near-earth-objects-page.ts` (styles array) — per `research.md` §2, `FR-002`. **Verified**: 4 columns at 1440px.
- [X] T004b [US1] Change `<orbit-container>` to `<orbit-container size="wide">` in `src/app/features/near-earth-objects/pages/near-earth-objects-page/near-earth-objects-page.ts` template — per `research.md` §2 Addendum 2, `FR-002`. **Verified**.
- [X] T005 [US1] Change `<orbit-container>` to `<orbit-container size="wide">` in `src/app/features/astronomy/pages/astronomy-page/astronomy-page.ts` template — per `research.md` §3, `FR-001`/`FR-003` prerequisite. **Done**.
- [X] T006 [P] [US1] In `src/app/features/about/about-page/about-page.html`, change `<orbit-container>` to `<orbit-container size="wide">`; **and** in `src/app/features/about/about-page/about-page.scss`, remove `max-width: 65ch` from the `.orbit-about` wrapper rule, re-applying `max-width: 65ch` only to the prose-bearing children (`&__body`, `&__tagline`, `&__quote`, `&__principle`) — per `research.md` §3 Addendum, `FR-001`. **Verified**: frame 1232px, paragraph 624px — exactly as intended.
- [X] T007 [P] [US1] In `src/app/features/search/pages/search-page/search-page.html`, change `<orbit-container>` to `<orbit-container size="wide">`; **and** in `src/app/features/search/pages/search-page/search-page.scss`, remove `max-width: 56ch` from the `.orbit-search` wrapper (re-applied 56ch to `&__heading`/`&__form`/`&__hint` only, left `&__results` free) — per `research.md` §3 Addendum, `FR-001`. **Verified**: container 1280px.
- [X] T008 [P] [US1] Extend `tests/neo.spec.ts` with Playwright assertions on column count at 1440px (≥3 distinct x-positions) and single-column at 390px — per `quickstart.md` Scenario 1, `SC-002`. **Done**, passing.
- [X] T009 [P] [US1] New `tests/layout.spec.ts` asserting container width >1100px at 1440px across all 4 routes (pre-feature baseline was ~900-960px) — per `SC-001`. **Done**, passing.

**Checkpoint**: User Story 1 fully functional and testable independently — desktop space usage fixed across all four routes.

---

## Phase 4: User Story 2 - Images read as high-quality and intentional, never as broken or stretched (Priority: P1)

**Goal**: the Astronomy hero image renders at cinematic scale when real, and whenever a usable image can't be shown — low-resolution 200-OK payload, or total provider failure — a curated, honest Fallback Imagery Set substitute appears instead of a broken/blurry asset or a blunt error screen.

**Independent Test**: (a) real photo at 1440px renders hero-scaled; (b) a mocked low-res response and a mocked 503 both result in a Fallback Imagery Set image with disclosure caption, never the broken asset and never a full-page error (`spec.md` SC-005, `quickstart.md` Scenarios 2–4).

### Tests for User Story 2 ⚠️

- [X] T017 [P] [US2] Unit test in `src/app/shared/ui/media-viewer/media-viewer.spec.ts`: given a `load` event where `naturalWidth`/`naturalHeight` < 600×600, assert the Fallback Imagery Set renders, not the original `<img>`. **Done** (3 tests, all passing).
- [X] T018 [P] [US2] Unit test in `src/app/shared/ui/fallback-image/fallback-image.spec.ts`. **Done** (5 tests) — adjusted to not assert on translated text content, since `provideTranslocoTesting()` uses an intentionally empty loader project-wide (same convention as `hazard-badge.spec.ts`); asserts structure (caption element always present, image deterministic across instances) instead.
- [X] T019 [P] [US2] Unit test in `src/app/features/astronomy/infrastructure/mappers/apod.mapper.spec.ts` (extend existing regression suite per `BR-095`). **Done** — reproduces the exact string captured live during the audit.

### Implementation for User Story 2

- [X] T010 [US2] Create `FallbackImageEntry` array + `FallbackImage` component (`src/app/shared/ui/fallback-image/fallback-image.ts`) rendering an entry from `public/images/fallback/` plus a disclosure caption keyed by its `reason` input (`'low-quality' | 'provider-error'`) — per `contracts/component-contracts.md`, `data-model.md`. **Done** — inline template/styles (matches project convention for `shared/ui/*`, no external `.html`/`.scss`). Selection is **deterministic (day-of-year based), not `Math.random()`** — avoids an SSR/client hydration mismatch (NG0500), this app's own documented hydration-bug history (`orbit-context.md` SESSION-011).
- [X] T011 [US2] Add `fallback.low-quality.caption` / `fallback.provider-error.caption` i18n keys to `public/i18n/pt.json` and `public/i18n/en.json`. **Done**.
- [X] T012 [US2] Extend `onLoad()` in `src/app/shared/ui/media-viewer/media-viewer.ts` to read `naturalWidth`/`naturalHeight` from the load event, compare against 600×600px, and swap to `<orbit-fallback-image reason="low-quality">` in place of the `<img>` before `loaded` is ever set — per `research.md` §4, `FR-004`, `FR-011`. **Done**, verified by unit test.
- [X] T013 [US2] Add `height: min(70vh, 900px)` + `object-fit: cover` to `.orbit-media-viewer__img` (and matching treatment in `FallbackImage`, so the fallback is just as cinematic) scoped to `$breakpoint-md` and above — per `research.md` §3, `FR-003`. **Done**.
- [X] T014 [US2] In `src/app/features/astronomy/pages/astronomy-page/astronomy-page.ts`, `observation.error()` branch now renders `<orbit-fallback-image reason="provider-error">` + a compact `<orbit-error-state [compact]="true">` — per `research.md` §5, `FR-012`/`FR-013`. **Done** — added a new optional `compact` input to `ErrorState` (backward-compatible, all other call sites unaffected) rather than fighting view-encapsulation from outside.
- [X] T015 [US2] Same composition in `near-earth-objects-page.ts`'s `neos.error()` branch. **Done**.
- [X] T016 [US2] `apod.mapper.ts` now exports `sanitizeExplanation()`, strips `Tomorrow's picture:...` boilerplate + trailing whitespace — per `FR-005`. **Done**, verified by unit test with the exact captured string.
- [X] T020 [US2] Extend `tests/astronomy.spec.ts` with Playwright route-interception scenarios per `quickstart.md` Scenarios 3–4. **Done**, 2 new tests passing. **Real finding**: `page.route()` cannot intercept this app's SSR fetch (runs in the Angular Universal Node process, not the browser) — both tests now do a real initial navigation first, install the mock, then trigger a client-side re-fetch via `DateNavigator`'s Next button (only client-side `fetch()` calls are interceptable). Also live-validated against today's actual NASA degradation (title "NASA Science", 121×102 logo) — the real Carina Nebula fallback image rendered correctly at hero scale with disclosure caption.
- [X] T021 [US2] Manually verify LCP/CLS on `/astronomy` — per `quickstart.md` Scenario 7, `FR-011`, `SC-006`. **Done, partial**: measured via `PerformanceObserver` in-browser — **CLS = 0.017** (well under the 0.1 "good" threshold, confirms the swap-before-fade design in T012 works as intended, no visible shift). **LCP = 3488ms** in `ng serve` dev mode — not a reliable production signal (dev build is unminified, includes HMR/source-map overhead, plus live NASA fetch latency); no numeric pre-feature baseline was captured before implementation started, so a precise regression comparison isn't possible from this session alone. **Recommend**: re-measure with `ng build --configuration production` + a static server before treating `SC-006`'s LCP half as fully closed; CLS half is confidently closed. **Blocker found (pre-existing, unrelated to this feature)**: `angular.json`'s production `security.allowedHosts: []` rejects every request to the built SSR server with 400 ("Header host... is not allowed"), including its own default `localhost:4000` — this blocked a production LCP measurement in this session. Not touched/fixed here (out of scope for a UI/UX feature); flagging for whoever owns Fase 8 (Production) deploy config.

**Checkpoint**: User Stories 1 AND 2 both work independently — this is the MVP slice the user explicitly prioritized (the "imagens sem qualidade" complaint).

---

## Phase 5: User Story 3 - Mobile header and in-page navigation never visually break (Priority: P2)

**Goal**: at 390px, the language switcher stays integrated with nav (no orphaned second line), nav overflow has a visible affordance, and the NEO week-range label never wraps past two lines or collides with its neighbors.

**Independent Test**: at 390px, every nav item is reachable without undiscoverable scrolling, and the week-range label fits within two lines without overlap (`spec.md` SC-004, `quickstart.md` Scenario 5).

### Implementation for User Story 3

- [X] T022 [US3] Remove `flex-wrap: wrap` from `.orbit-header`, `:host { flex: 1 1 auto; min-width: 0; }` on `Navigation` — per `research.md` §8, `FR-006`. **Done** (bundled into T003 edit, same files). **Verified** at 390px.
- [X] T023 [US3] CSS-only scroll-fade affordance (sticky gradient `::after`) on `.orbit-navigation` — per `research.md` §9, `FR-007`. **Done** (bundled into T003 edit). **Verified**: nav scrolls, "Sobre" reachable.
- [X] T024 [US3] Fix `.orbit-neo-week-nav__range` wrapping in `src/app/features/near-earth-objects/pages/near-earth-objects-page/near-earth-objects-page.ts` styles so the label never exceeds two lines nor overlaps the prev/next buttons at mobile widths — per `FR-008`. **Done** (bundled with T004): parent gets `flex-wrap: wrap`, range gets `white-space: nowrap; order: 3; flex: 1 0 100%` at mobile — prev/next share line 1, range alone on line 2. **Verified** at 390px.

### Tests for User Story 3

- [X] T025 [P] [US3] New `tests/navigation.spec.ts` at 390px: language switcher/nav same row, "Sobre" reachable via scroll. **Done**, passing.
- [X] T026 [P] [US3] Extended `tests/neo.spec.ts`: week-range label height <48px (≤2 lines) and no vertical overlap with prev/next buttons at 390px. **Done**, passing.

**Checkpoint**: User Stories 1, 2 AND 3 all independently functional.

---

## Phase 6: User Story 4 - Text and UI meet accessible contrast and locale consistency (Priority: P3)

**Goal**: muted label text meets WCAG AA contrast; the Search date input displays PT-consistent formatting.

**Independent Test**: automated contrast check reports zero AA failures; date input shows/accepts PT-formatted dates (`spec.md` SC-003, `quickstart.md` Scenario 6).

### Implementation for User Story 4

- [X] T027 [US4] Update `--color-text-tertiary` — per `research.md` §10, `FR-009`. **Done**: `#6b7284` → `#747b8d`.
- [X] T027b [US4] Audit remaining text-color tokens. **Done** — computed all pairs: `textPrimary`/`textSecondary`/`accentBlue`/`warning`/`error` all already ≥6:1 on both `bg` and `surface-1`, comfortably passing. **Real finding**: the first `#71788a` candidate for `textTertiary` passed against `--color-bg` (4.56:1) but **failed against `--color-surface-1`** (4.37:1, used as the background inside `NeoCard`/`ErrorState` etc.) — `FR-009`'s "all pairs" wording was right to insist on this. Final value `#747b8d` passes both (4.76:1 / 4.56:1).
- [X] T028 [US4] Add a PT-formatted live read-out (`DatePipe`, `'d MMMM yyyy'`) next to the `<input type="date">` in `src/app/features/search/pages/search-page/search-page.html`/`.ts` — per `research.md` §7 Correction, `FR-010`. **Done** — `lang="pt"` alone was tried first and verified NOT to change the native widget's format in Chromium (kept the attribute anyway, harmless, but it's not the real fix); added a `pendingDate` signal + `(change)` binding + PT read-out instead.

### Tests for User Story 4

- [X] T029 [P] [US4] New unit test `src/styles/_tokens.spec.ts`. **Done** — 9 pairs checked, all ≥4.5:1 (values hardcoded + commented, not read via `fs`: no Node types/`__dirname` in this browser-targeted project, and adding `@types/node` for one test would be a new dependency).
- [X] T030 [P] [US4] New `tests/search.spec.ts` — Playwright check that the PT read-out (not the native input itself) is PT-formatted and updates live. **Done**, passing.

**Checkpoint**: all four user stories independently functional — full feature scope complete.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T031 [P] Run all seven `quickstart.md` validation scenarios end-to-end manually. **Done** — Scenarios 1-6 confirmed via live browser verification + automated tests throughout implementation; Scenario 7 (performance) partial, see T021.
- [X] T032 Run the full existing test suite and confirm zero regressions. **Done**: **123/123 unit tests pass** (up from 98 — +25 new: FallbackImage ×5, MediaViewer ×3, tokens contrast ×9, apod.mapper sanitize ×2, plus pre-existing suite unaffected), **57/58 E2E pass** across both Playwright projects (Mobile Chrome + chromium); the 1 failure was confirmed flaky (resource contention running 58 tests at 3 workers against one dev server) — passes clean in isolation/re-run.
- [X] T033 [P] Update `docs/orbit-plan.md` Fase 7 checklist and `docs/orbit-context.md`. **Done** (see SESSION-013 continuation).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: depends on Setup; T003 touches `header.scss`/`navigation.scss`/`observation-detail.ts` — **T022 (US3) explicitly depends on T003 completing first**, since both edit `header.scss`/`navigation.scss`; complete Phase 2 before starting US3 CSS work to avoid conflicting edits.
- **User Stories (Phase 3–6)**: all depend on Foundational completion. US1 and US3 can proceed in parallel (different files: NEO page/containers vs. header/nav). US2 can proceed in parallel with US1/US3 (different files: MediaViewer/FallbackImage/mapper vs. layout/nav) but is the highest-value story — do it first if working solo.
- **Polish (Phase 7)**: depends on all four stories being complete.

### Within Each User Story

- US1: T004 and T004b both touch `near-earth-objects-page.ts` — do sequentially, not in parallel.
- US2: T010 (FallbackImage component) blocks T012, T014, T015 (all three consume it) — do T010/T011 first.
- US2: T012/T013 share `media-viewer.ts` — not parallelizable with each other despite both being single-file edits in sequence.
- US3: T022/T023 share `navigation.scss` — do sequentially, not in parallel.

### Parallel Opportunities

- T002 (image sourcing) can run alongside T003 (Foundational CSS token prep).
- Within US1: T006, T007, T008, T009 are all `[P]` (different files from T004/T005 and from each other).
- Within US2: T017, T018, T019 (all unit tests, different files) are `[P]`.
- Within US3: T025, T026 are `[P]` (different spec files/concerns).
- Within US4: T029, T030 are `[P]`.
- US1, US2, US3 implementation work can be done by different people/sessions in parallel once Phase 2 is done — they touch non-overlapping files except where noted above.

---

## Parallel Example: User Story 1

```bash
# After T004/T005 land, these four can run together:
Task: "Container size=wide on about-page.html (T006)"
Task: "Container size=wide on search-page.ts template (T007)"
Task: "Playwright grid column-count check in tests/neo.spec.ts (T008)"
Task: "Playwright content-width check across routes (T009)"
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2 only)

These are both P1 and together address the user's explicit top complaint ("imagens sem qualidade e pequenas, não impressiona") plus the single most visible structural flaw (wasted desktop space). Stop and validate after Phase 4 before continuing to P2/P3 polish.

1. Phase 1 (Setup) → Phase 2 (Foundational) → Phase 3 (US1) → Phase 4 (US2).
2. **STOP and VALIDATE**: run `quickstart.md` Scenarios 1–4 and 7.
3. Phase 5 (US3) and Phase 6 (US4) can follow in either order, or in parallel if more than one person is available — both are independent of US1/US2's internals.
4. Phase 7 (Polish) last.

### Incremental Delivery

Each story phase ends with a working, independently-demoable increment — the grid/container work (US1) and the image resilience work (US2) are each individually meaningful improvements even if the other three stories were never started.
