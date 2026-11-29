# Implementation Plan: Image Discovery & Detail Drawer

**Branch**: `002-image-discovery-drawer` | **Date**: 2026-11-29 | **Spec**: `specs/002-image-discovery-drawer/spec.md`

**Input**: Feature specification from `specs/002-image-discovery-drawer/spec.md`

## Summary

Close the product gap named in `docs/orbit-plan.md` §56 — ORBIT is an imagery product that today exposes one image per interaction, forces date-by-date navigation to see any of them, and has no click-for-detail anywhere. Four pieces, in dependency order: (1) a shared, native-`<dialog>`-based Detail Drawer, reused by everything that follows; (2) a new `/explore` topic-browsing destination backed by a new Worker route to the NASA Image and Video Library (`images-api.nasa.gov`), with client-side pool+shuffle for "see more" and no new server infra; (3) a copyright-aware Download/View-source gate in the Drawer, exact for APOD (reuses its existing clean `copyright` field) and conservative-by-design for the new provider (research.md §5); (4) `SearchPage` becoming genuinely data-driven for its Astronomy result (it renders zero live data today — a real finding from reading the code, not an assumption) so it can show an image thumbnail instead of a text card. No changes to `/apod`, `/neo`, or any existing domain class; one new Worker route; no new npm dependencies; no new Cloudflare bindings.

## Technical Context

**Language/Version**: TypeScript 5.x, Angular 22 (standalone, zoneless, signals-first, SSR via `@angular/ssr`) — unchanged from `001-ui-ux-optimization`.

**Primary Dependencies**: None new. Native `<dialog>` for the Detail Drawer (no CDK/Material — confirmed absent from the codebase today, same rejection already made in `001-ui-ux-optimization`, research.md §1). `@jsverse/transloco` (i18n, already in use) for all new user-facing strings (topic labels, Drawer actions, end-of-results message).

**Storage**: N/A — no database (`ADR-009`, unchanged). No new Cloudflare binding (KV/D1/etc.) — confirmed `worker/wrangler.toml` has none today beyond the `NASA_API_KEY` secret, and this feature doesn't justify adding one (research.md §6).

**Testing**: Vitest (unit/component, existing convention per feature folder), Playwright (E2E, mobile-first per `BR-092`) — new specs follow the exact existing per-component `*.spec.ts` convention (e.g. `hazard-badge.spec.ts` beside `hazard-badge.ts`).

**Target Platform**: Web — browser (Chromium/Firefox/Safari, evergreen, `<dialog>` fully supported) + Vercel SSR/CSR per route (`orbit-plan.md` §41).

**Project Type**: Web application — Angular frontend (`Orbit/src/app/`) + thin BFF (`Orbit/worker/`), one new route added to the BFF.

**Performance Goals**: `/explore` is CSR (research.md §7) — no SSR/LCP budget applies to it the way `001-ui-ux-optimization`'s `SC-006` applies to `/astronomy`. The Detail Drawer itself must open with no visible loading spinner for already-loaded grid/hero images (`SC-005`) — reuses `MediaViewer`'s existing fade-in, no new loading-state design needed for that path. New Worker route follows the same `Cache-Control` discipline as `/apod`/`/neo` (1-hour edge cache for topic search results, images-api-contract.md).

**Constraints**: Zero new npm dependencies (native `<dialog>`, no CDK/Material, no HTTP client library beyond existing `provideHttpClient(withFetch())`); zero new Cloudflare bindings; must not touch `/apod`/`/neo` route behavior or response shapes; must respect `BR-100` (Design System component maturity — Detail Drawer is justified as `shared/` from day one only because it has 3 real consumers at design time, documented in `component-contracts.md`, not created there by convenience); NEO stays untouched (no image source exists for it — out of scope by spec Assumption, not by oversight).

**Scale/Scope**: 1 new route (`/explore`), 1 new Worker route (`/images` + `/images/:nasaId/asset`), 1 new feature folder (`features/explore/`, full Domain/Application/Infrastructure/UI/Pages per the existing per-feature Clean-Architecture-inspired convention), 1 new shared component (`shared/ui/detail-drawer/`), modifications to `AstronomyPage`/`ObservationDetail` (wire into Drawer), `SearchPage` (becomes data-driven for its Astronomy result), `app.routes.ts`/`app.routes.server.ts`/`app.config.ts` (new route + DI token wiring).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` is still the unfilled generic template (confirmed — same state noted in `001-ui-ux-optimization/plan.md`). Gating against the project's real governing documents instead (`docs/orbit-business.md` BR-rules, `docs/orbit-plan.md` architecture decisions):

| Rule | Check | Result |
|---|---|---|
| `BR-061` — BFF obligatoire, Browser→ORBIT API→NASA boundary | New NASA Image Library calls go through a new Worker route, never direct from the browser — same boundary as `/apod`/`/neo` | PASS |
| `BR-098`/`BR-099` — ORBIT API error contract + trace correlation | New `/images` route reuses the existing `errorResponse()` helper and trace-id plumbing in `worker/src/index.ts` verbatim — no new error-formatting code | PASS |
| `BR-092` — mobile-first | FR-016 (bottom sheet) and the `/explore` grid are designed mobile-first from this plan, not retrofitted | PASS |
| `BR-100` — Design System component maturity (born local → promoted to `shared/` on 2nd real use) | `DetailDrawer` is placed in `shared/ui/` from day one — justified exception, documented in `component-contracts.md`, because it has 3 real consumers (`Astronomy`, `Search`, `Explore`) at design time, same reasoning already accepted for `FallbackImage` in `001-ui-ux-optimization`. `TopicPicker`/`ImageTile` stay feature-local in `features/explore/ui/` (single consumer, no promotion) | PASS |
| `BR-004`/`BR-021` — never invent missing data (e.g. absent copyright) | `MediaDetail.credit` models public-domain vs. credited as an explicit discriminated union, never guessed from an unreliable field (research.md §5, data-model.md) | PASS |
| `orbit-context.md` §9 — never fabricate scientific information | `DiscoveredImage.title`/`.explanation` come straight from NASA Image Library's own metadata, never generated; absent title falls back to the topic label, never a fabricated caption | PASS |
| `BR-077`/`BR-078` — hybrid rendering, SSR not a universal obligation | `/explore` is explicitly CSR, justified against request-amplification/provider-cost concerns already named in `plan.md` §45 (research.md §7) | PASS |
| No new dependencies without justification (`plan.md` §48, vendor lock-in discipline) | Technical Context above commits to zero new deps and zero new bindings; CDK re-considered and re-rejected | PASS |

No violations. Nothing to record in Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/002-image-discovery-drawer/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md         # Phase 1 output
├── contracts/            # Phase 1 output
│   ├── images-api-contract.md
│   └── component-contracts.md
└── tasks.md              # Phase 2 output (/speckit-tasks — not created here)
```

### Source Code (repository root: `Orbit/`)

Existing Angular 22 app, feature-oriented/Clean-Architecture-inspired (`ARCH-049`). This feature adds one new feature folder following the exact shape already used by `features/astronomy/` and `features/near-earth-objects/`, adds one shared component, and modifies three existing pages plus the BFF:

```text
Orbit/
├── src/app/
│   ├── shared/
│   │   ├── domain/
│   │   │   └── media-detail.ts                          # NEW — unified Drawer content shape (data-model.md)
│   │   └── ui/
│   │       └── detail-drawer/                            # NEW — native <dialog>, side panel / bottom sheet (research.md §1–2)
│   │           ├── detail-drawer.ts
│   │           └── detail-drawer.spec.ts
│   ├── features/
│   │   ├── explore/                                      # NEW feature — same shape as features/astronomy/
│   │   │   ├── domain/
│   │   │   │   ├── image-topic.ts                        # closed 7-topic union (data-model.md)
│   │   │   │   ├── discovered-image.ts
│   │   │   │   └── gallery.repository.ts                 # GalleryRepository interface + GALLERY_REPOSITORY token
│   │   │   ├── application/
│   │   │   │   └── search-discovered-images-by-topic.ts  # use case
│   │   │   ├── infrastructure/
│   │   │   │   ├── dto/images-api-response.dto.ts
│   │   │   │   ├── mappers/images-api.mapper.ts           # maps DTO → DiscoveredImage, never infers copyright (research.md §5)
│   │   │   │   └── nasa-image-library.repository.ts       # implements GalleryRepository, calls Worker /images
│   │   │   ├── pages/explore-page/
│   │   │   │   └── explore-page.ts                        # owns pool/shuffle/offset/end-of-results state (research.md §6)
│   │   │   └── ui/
│   │   │       ├── topic-picker/topic-picker.ts
│   │   │       └── image-tile/image-tile.ts                # lighter load-failure check only, no 600px gate (research.md §4)
│   │   ├── astronomy/
│   │   │   ├── pages/astronomy-page/astronomy-page.ts     # wire click → DetailDrawer via MediaDetail mapping
│   │   │   └── ui/observation-detail/observation-detail.ts # image becomes clickable (FR-001)
│   │   └── search/pages/search-page/
│   │       ├── search-page.ts                              # NEW: resource() + ASTRONOMY_REPOSITORY (FR-014, research.md §8)
│   │       └── search-page.html                            # Astronomy card → image thumbnail, opens DetailDrawer
│   ├── app.routes.ts                                        # + path: 'explore'
│   ├── app.routes.server.ts                                 # + { path: 'explore', renderMode: RenderMode.Client }
│   └── app.config.ts                                        # + GALLERY_REPOSITORY provider
└── worker/src/
    ├── env.ts                                               # UNCHANGED — images-api.nasa.gov is keyless
    ├── index.ts                                             # + route dispatch for /images*
    ├── nasa/
    │   └── nasa-image-library.client.ts                     # NEW — same Provider Adapter shape as nasa-apod.client.ts
    └── routes/
        └── images.ts                                        # NEW — GET /images, GET /images/:nasaId/asset
```

**Structure Decision**: `features/explore/` mirrors `features/astronomy/`'s existing Domain/Application/Infrastructure/Pages/UI split exactly — no new architectural pattern introduced, just the established one applied to a new provider and a new (non-date-based) kind of discovery. `DetailDrawer` is the one component placed directly in `shared/`, justified at design time per the Constitution Check above. Everything else (`TopicPicker`, `ImageTile`) stays feature-local per `BR-100`'s default, having exactly one consumer each.

## Complexity Tracking

*No Constitution Check violations — table intentionally empty.*
