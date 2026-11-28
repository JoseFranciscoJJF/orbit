# Implementation Plan: UI/UX Optimization & Visual Scalability

**Branch**: `001-ui-ux-optimization` | **Date**: 2026-11-27 | **Spec**: `specs/001-ui-ux-optimization/spec.md`

**Input**: Feature specification from `specs/001-ui-ux-optimization/spec.md`

## Summary

Fix the gap between ORBIT's narrow single-column layout (every page, every breakpoint) and its stated "cinematic window to the universe" identity, and close a real resilience gap caught live during the audit: ORBIT currently renders any 200-OK-but-garbage image (or any total provider failure) as if it were a normal, successful observation. The approach is presentation-layer only — widen the existing `Container`/`Stack` layout system past real breakpoints, turn `/near-earth-objects`'s flat card list into a responsive grid, give the Astronomy hero image room to be a hero, and add an image-quality gate plus a small self-hosted "Fallback Imagery Set" that stands in (with honest, non-alarming disclosure) whenever a real image can't be trusted — whether because it's technically present but garbage (FR-004) or because the provider request failed outright (FR-012/FR-013). No Domain/Application/BFF changes; no new runtime dependencies.

## Technical Context

**Language/Version**: TypeScript 5.x, Angular 22 (standalone, zoneless, signals-first, SSR via `@angular/ssr`)

**Primary Dependencies**: Angular CDK/Material — **not used**, deliberately (see Research); `@jsverse/transloco` (i18n, already in use); no new dependency introduced by this feature.

**Storage**: N/A — no database in MVP (`ADR-009`); Fallback Imagery Set is static files under `public/`, not a data store.

**Testing**: Vitest (unit, component), Playwright (E2E, already configured mobile-first per `BR-092`).

**Target Platform**: Web — browser (Chromium/Firefox/Safari, evergreen) + SSR (Vercel Functions per `orbit-plan.md` §41, migration from the current Cloudflare Worker dev setup is tracked separately in Fase 8, out of scope here).

**Project Type**: Web application — Angular frontend (`Orbit/src/app/`) + thin BFF (`Orbit/worker/`, untouched by this feature).

**Performance Goals**: No LCP regression, no new CLS, vs. current baseline on `/astronomy` and `/near-earth-objects` (`FR-011`, `SC-006`). No bundle-size budget change requested by this feature, but the "universo enorme, bundle não" principle (`orbit-analise.md` §20) still applies — Fallback Imagery Set files must be reasonably compressed, not raw multi-MB originals.

**Constraints**: Zero new npm dependencies (grid via plain CSS Grid, image check via `HTMLImageElement.naturalWidth/naturalHeight`, no image-processing library); must not touch Domain/Application/BFF layers (`BR-061` boundary stays); must respect existing Design System maturity rule (`BR-100` — component changes happen in place, no premature promotion to `shared/` beyond what's already there).

**Scale/Scope**: 4 routes (`/astronomy`, `/near-earth-objects`, `/search`, `/about`), shared `Container`/`Stack` layout primitives, `NeoCard` grid, `MediaViewer`/`ObservationDetail` hero treatment, header/navigation mobile layout, ~5–10 new static fallback images.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` is still the unfilled generic template (`/speckit-constitution` was never run for ORBIT) — it has no project-specific principles to gate against. The project's actual governing rules live in `docs/orbit-business.md` (101 `BR-XXX` rules, normative) and `docs/orbit-plan.md` (architecture decisions). Gating against those instead:

| Rule | Check | Result |
|---|---|---|
| `BR-061` — BFF obligatoire, Browser→ORBIT API→NASA boundary | This feature touches Presentation only; no new direct provider calls from the browser | PASS |
| `BR-092` — mobile-first | User Story 3 (FR-006–008) explicitly fixes mobile-first violations found in audit | PASS |
| `BR-100` — Design System component maturity (nasce local → sobe a `shared` na 2ª utilização) | `NeoCard` grid stays in its feature folder; only genuinely cross-feature pieces (e.g. a new `FallbackImage` presentational wrapper, if it ends up used by both Astronomy and future features) are candidates for `shared/ui/`, not created there by default | PASS |
| `BR-101` — hazard classification never inferred locally | Untouched by this feature (no hazard logic changes) | N/A |
| `orbit-context.md` §9 — "nunca fabricar informação científica" | `FR-012` explicitly requires the Fallback Imagery Set to never be presented as real data for the requested date | PASS (this is the principle that shaped `FR-012`'s design, not a risk to it) |
| "Performance é requisito arquitectural" (`orbit-analise.md` §20, `plan.md` Estado Geral) | `FR-011`/`SC-006` make this an explicit, testable gate for this feature, not an afterthought | PASS |
| No new dependencies without justification (`plan.md` §48, vendor lock-in / dependency discipline) | Technical Context above commits to zero new deps; CDK considered and rejected (see Research) | PASS |

No violations. Nothing to record in Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/001-ui-ux-optimization/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md         # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks — not created here)
```

### Source Code (repository root: `Orbit/`)

This is an existing Angular 22 app (feature-oriented, Clean-Architecture-inspired per `ARCH-049`) — this feature modifies Presentation-layer files only, no new top-level structure:

```text
Orbit/
├── src/
│   ├── styles/
│   │   └── _tokens.scss                         # EXISTING breakpoint tokens ($breakpoint-sm/md/lg/xl) — reuse, don't duplicate
│   ├── app/
│   │   ├── shared/ui/
│   │   │   ├── container/container.ts            # widen breakpoint behavior (FR-001)
│   │   │   ├── stack/stack.ts                     # add optional grid-capable variant or new sibling component (FR-002)
│   │   │   ├── media-viewer/media-viewer.ts       # hero scale + image-quality gate + fallback wiring (FR-003, FR-004, FR-011)
│   │   │   └── fallback-image/                    # NEW — small presentational component wrapping Fallback Imagery Set selection + disclosure caption (FR-012)
│   │   ├── features/astronomy/
│   │   │   └── ui/observation-detail/observation-detail.ts   # hero sizing consumer (FR-003)
│   │   ├── features/about/about-page/
│   │   │   ├── about-page.html                     # Container → size="wide" (FR-001)
│   │   │   └── about-page.scss                     # remove blanket `.orbit-about` max-width, re-scope to prose children only (FR-001, found in /speckit-analyze)
│   │   ├── features/near-earth-objects/
│   │   │   ├── pages/near-earth-objects-page/near-earth-objects-page.ts  # swap flat orbit-stack for a grid container + Container → size="wide" (FR-002; wide-container part found missing in /speckit-analyze)
│   │   │   └── ui/neo-card/neo-card.ts             # card sizing for grid context
│   │   ├── features/search/pages/search-page/
│   │   │   ├── search-page.html                   # Container → size="wide" + native date input locale fix (FR-001, FR-010)
│   │   │   └── search-page.scss                    # remove blanket `.orbit-search` max-width (FR-001, found in /speckit-analyze)
│   │   └── shell/
│   │       ├── header/header.html, header.scss     # mobile wrap fix (FR-006)
│   │       └── navigation/navigation.scss          # overflow affordance (FR-007)
│   └── public/
│       └── images/fallback/                        # NEW — ~5–10 self-hosted curated high-res space images (FR-012)
└── worker/                                          # untouched — no BFF changes in this feature
```

**Structure Decision**: Pure Presentation-layer modification inside the existing feature-oriented tree. One new component (`shared/ui/fallback-image/`) is added directly under `shared/` rather than "born local" first, as an explicit, narrow exception to `BR-100`'s default — justified because it has exactly two known consumers from day one (Astronomy's `MediaViewer` and, per `FR-012`/`FR-013`, any future route needing the same provider-failure treatment), so the 2nd-use threshold `BR-100` asks for is already met at design time, not retrofitted later.

## Complexity Tracking

*No Constitution Check violations — table intentionally empty.*
