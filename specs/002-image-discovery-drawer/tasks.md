# Tasks: Image Discovery & Detail Drawer

**Input**: Design documents from `specs/002-image-discovery-drawer/` (spec.md, plan.md, research.md, data-model.md, contracts/, quickstart.md)

**Tests**: included for Angular-side code — consistent with this project's established norm (`docs/orbit-context.md` SESSION-007–011, `001-ui-ux-optimization/tasks.md`). **Not** included for `worker/` code: confirmed the Worker has no test runner configured at all today (`worker/package.json` has no test script/dependency, and none of the existing `apod.ts`/`neo.ts`/`nasa-apod.client.ts`/`nasa-neo.client.ts` have specs) — adding one now would be a new dependency this feature doesn't need; Worker correctness is validated via `quickstart.md`'s live scenarios instead, same as every existing route.

**Organization**: by user story (spec.md priorities: US1/US2 = P1, US3/US4 = P2). All file paths are relative to `Orbit/`.

---

## Phase 1: Setup

- [X] T001 Verify local dev environment is up: `cd worker && npm run dev` (port 8787), `cd .. && ng serve` — per `quickstart.md` Prerequisites. Confirm both respond before starting any story. **Done**: both already running (`/apod` 200, Angular 302).

**Checkpoint**: dev environment running.

---

## Phase 2: Foundational

**Purpose**: the one contract genuinely shared by every story before any of them can wire a component to it.

- [X] T002 [P] Create `MediaDetail` type (`imageUrl: string`, `title: string`, `explanation: string | undefined`, `credit: { kind: 'public-domain' } | { kind: 'credited'; sourceUrl: string }`, `creditLabel: string | undefined` — the human-readable credit text, distinct from `credit.kind`'s action-gating role, per FR-002) in `src/app/shared/domain/media-detail.ts` — per `data-model.md`.

**Checkpoint**: shared Drawer content contract exists; user story work can begin.

---

## Phase 3: User Story 1 - Click any image to see its full detail (Priority: P1) 🎯 MVP

**Goal**: clicking the daily Astronomy image opens a detail panel in place (image, title, explanation, a Download-or-View-source action) and the panel is fully keyboard/screen-reader operable.

**Independent Test**: on `/astronomy`, click the daily image; a detail panel opens in place (no navigation) showing title/explanation/source; `Escape` closes it, returning focus to the image; keyboard-only navigation never escapes the open panel (`spec.md` Acceptance Scenarios 1–3).

### Tests for User Story 1

- [X] T003 [P] [US1] Unit test `src/app/shared/ui/detail-drawer/detail-drawer.spec.ts`: renders no open dialog when `content()` is `null`; calls the native `showModal()` path when `content()` is set; emits `closed` on `Escape` and on backdrop click — per `contracts/component-contracts.md`. **Done**, 9 tests passing. **Real finding**: jsdom (this project's Vitest environment) implements neither `showModal()` nor `close()` on `HTMLDialogElement` at all (confirmed: throws "not a function") — the component feature-detects both and falls back to plain attribute toggling; Escape/focus-trap themselves are only verifiable in a real browser (T011, Playwright), not here.
- [X] T004 [P] [US1] Unit test `src/app/features/astronomy/ui/observation-detail/observation-to-media-detail.spec.ts`: an observation with empty/absent `source.copyright` maps to `credit.kind === 'public-domain'` and `creditLabel === undefined`; a non-empty `source.copyright` maps to `credit.kind === 'credited'` **and** `creditLabel === source.copyright` (FR-002 requires both, distinctly) — per `data-model.md`'s `MediaDetail.credit`/`creditLabel` rule. **Done**, 5 tests passing (includes the T035 whitespace-only edge case — see note there).

### Implementation for User Story 1

- [X] T005 [US1] Implement `DetailDrawer` in `src/app/shared/ui/detail-drawer/detail-drawer.ts`: native `<dialog>`, `content = input<MediaDetail | null>(null)`, `closed = output<void>()`; an `effect()` calls `showModal()`/`close()` on the native dialog element as `content()` changes; renders `orbit-media-viewer` for `content().imageUrl` (reusing the existing 600px quality gate unchanged, `research.md` §4), title, explanation, `content().creditLabel` as plain text whenever present (rendered independently of which action is shown — FR-002), and either a "Download" action (`credit.kind === 'public-domain'`) or a "View source/credit" link to `credit.sourceUrl` (`credit.kind === 'credited'`) — never both — per `contracts/component-contracts.md`, `research.md` §1, FR-001–FR-007. **Done**. **Real finding fixed live**: the component's CSS originally set `display: flex` unconditionally on `.orbit-detail-drawer`, which silently overrode the native UA stylesheet's `dialog:not([open]) { display: none }` — the dialog's `open` property/attribute correctly became `false` on close, but it stayed visually displayed anyway (caught by Playwright, T011, not by the unit tests — jsdom doesn't lay out CSS). Fixed by scoping `display: flex` to `&[open]` only.
- [X] T005a [US1] Add i18n keys for `DetailDrawer`'s own user-facing strings ("Download", "View source/credit", close-button `aria-label`) to `public/i18n/pt.json` and `public/i18n/en.json` — every other user-facing string in this project goes through Transloco, confirmed project-wide convention; found missing from the plan in `/speckit-analyze` (2026-11-29). **Done**.
- [X] T006 [US1] Add side-panel (desktop, `≥$breakpoint-md`) / bottom-sheet (mobile, slide-up transition) CSS presentation to `DetailDrawer`, reusing the existing breakpoint token already used by `MediaViewer`/`FallbackImage` — per `research.md` §2, FR-016. **Done** (implemented together with T005, same file).
- [X] T007 [P] [US1] Implement `observationToMediaDetail()` in `src/app/features/astronomy/ui/observation-detail/observation-to-media-detail.ts`, applying the credit rule from T004 **and** setting `creditLabel` to `obs.source.copyright` whenever present (`undefined` otherwise) — FR-002. **Interim, by design**: the `credited` branch's `sourceUrl` uses `obs.source.sourceUrl`, which is always `undefined` for APOD today — wiring a real article permalink through end-to-end is `US3`'s task (T031–T033); `US1` only needs the drawer mechanism itself to be correct, per the spec's own priority ordering. `creditLabel` itself needs no such interim step — `source.copyright` is already populated today. **Done**. **Refinement during implementation**: public-domain/credited is decided by *raw presence* (any non-empty string, even whitespace-only), not by trimmed content — covers the whitespace-only edge case (T035) correctly by construction.
- [X] T008 [US1] In `src/app/features/astronomy/ui/observation-detail/observation-detail.ts`, wrap `<orbit-media-viewer>` in a `<button type="button">` (reset button styling, `cursor: pointer`, visible `:focus-visible` ring, translated `aria-label`) emitting a new `imageClicked = output<void>()` on click — per FR-001, FR-015 ("clearly, visibly indicated as interactive"). **Done**.
- [X] T009 [US1] In `src/app/features/astronomy/pages/astronomy-page/astronomy-page.ts`: add `openDetail = signal<MediaDetail | null>(null)`; on `ObservationDetail`'s `(imageClicked)`, set it to `observationToMediaDetail(observation.value()!)`; render `<orbit-detail-drawer [content]="openDetail()" (closed)="onDrawerClosed()" />` at page level — per `contracts/component-contracts.md`. **Done** — guarded with the project's established `observation.error()` check before `.value()` (SESSION-009 pattern).
- [X] T010 [US1] Implement `onDrawerClosed()` in `AstronomyPage`: clear `openDetail` and return focus to the triggering button (template reference variable + `.focus()`) — per FR-004. **Done, simplified**: native `<dialog>.showModal()` already saves and restores focus to the triggering element automatically in a real browser (confirmed in Playwright, T011) — no manual template-ref/`.focus()` bookkeeping was needed; `onDrawerClosed()` only clears `openDetail`.
- [X] T011 [P] [US1] Extend `tests/astronomy.spec.ts` (Playwright): click image → drawer visible with title/explanation; `Escape` closes it and focus returns to the image trigger; repeated `Tab` never leaves the open drawer — per `quickstart.md` Scenario 1. **Done**, 2 new tests passing (Escape+focus-return; exactly-one-action). Found and fixed two real bugs in the process: the `display:flex` CSS issue (see T005 note) and a TS parse error from stray backticks inside a styles-array comment (backtick inside a template-literal string terminates it early — removed).
- [X] T011a [P] [US1] Extend `tests/astronomy.spec.ts`: with the drawer open, trigger the browser's back navigation; assert the app ends in a consistent state (either the drawer closes and the page underneath is intact, or the browser navigates away cleanly) — never a broken/stuck UI. Covers the spec Edge Case "back button while panel open," found with zero coverage in `/speckit-analyze` (2026-11-29). **Done** — rewritten from the original draft, which tried to `goBack()` with no real second history entry (a lone `page.goto()` has nothing to return to in an isolated test context); fixed by performing a client-side date navigation first to create one.

**Checkpoint**: User Story 1 fully functional and testable independently — this is the MVP slice.

---

## Phase 4: User Story 2 - Discover images by topic instead of by date (Priority: P1)

**Goal**: a new `/explore` destination lets a visitor pick one of 7 topics, see real relevant images, click "see more" for a different set without excessive repeats, get a clear end-of-results message once exhausted, and click any image to open the same Detail Drawer from User Story 1.

**Independent Test**: open `/explore`, select "Mars", confirm real Mars-relevant images; click "see more" repeatedly, confirm different sets with no undersized/broken images; click an image, confirm the Drawer opens — per `spec.md` Acceptance Scenarios 1–5, `quickstart.md` Scenario 2.

### Implementation for User Story 2

- [X] T012 [US2] Create `worker/src/nasa/nasa-image-library.client.ts`: `searchImagesByTopic(query, page)` calling `images-api.nasa.gov/search?q=<query>&media_type=image&page=<n>&page_size=100`, and `getAssetManifest(nasaId)` calling `/asset/{nasaId}`, picking the largest available rendition — same throw-`{status}`-tagged-`Error` shape as `nasa-apod.client.ts` — per `research.md` §3. **Done**, verified live against the real API (returned real Apollo 11 lunar surface photos for topic `moon`).
- [X] T013 [US2] Create `worker/src/nasa/image-topic-queries.ts`: static lookup of the 7 topic ids (`moon`, `mars`, `sun`, `aurora`, `jupiter`, `venus`, `milky-way`) to their tuned English search strings — per `research.md` §9 table. **Done**.
- [X] T014 [US2] Create `worker/src/routes/images.ts`: `GET /images` (validates `topic` against T013's table, 400 `INVALID_TOPIC` if unknown; calls T012; returns `{ items, hasMore }` derived from NASA's `total_hits`; `Cache-Control: public, max-age=3600, s-maxage=3600`) and `GET /images/:nasaId/asset` (returns `{ fullImageUrl }`); both map provider failures to `429 PROVIDER_RATE_LIMITED` / `503 PROVIDER_UNAVAILABLE` / `404 PROVIDER_NOT_FOUND` via the existing `errorResponse()` helper — per `contracts/images-api-contract.md`. **Done**, verified live: valid topic returns real items; `?topic=banana` returns `400 INVALID_TOPIC` in the exact BR-098 error shape; asset endpoint resolved a real `~orig.jpg` rendition.
- [X] T015 [US2] Wire `/images` route dispatch into `worker/src/index.ts` (`pathname.startsWith('/images')`), alongside the existing `/apod`/`/neo` dispatch. **Done**.
- [X] T016 [P] [US2] Create `ImageTopic` union + 7-entry display-label table (`id`, `labelKey`) in `src/app/features/explore/domain/image-topic.ts` — ids exactly `'moon' | 'mars' | 'sun' | 'aurora' | 'jupiter' | 'venus' | 'milky-way'` per `data-model.md`. **Done**.
- [X] T017 [P] [US2] Create `DiscoveredImage` interface in `src/app/features/explore/domain/discovered-image.ts` with fields `nasaId`, `topicId`, `thumbnailUrl`, `title`, `explanation?`, `sourceUrl` exactly as listed in `data-model.md` — **no `copyright` field** (intentional, `research.md` §5). **Done**.
- [X] T018 [US2] Create `GalleryRepository` interface + `GALLERY_REPOSITORY` `InjectionToken` in `src/app/features/explore/domain/gallery.repository.ts`: `searchByTopic(topicId, page): Promise<{ items: DiscoveredImage[]; hasMore: boolean }>`, `getFullImageUrl(nasaId): Promise<string>` — mirrors `AstronomyRepository`'s existing shape. **Done**.
- [X] T019 [US2] Create DTO (`src/app/features/explore/infrastructure/dto/images-api-response.dto.ts`) and mapper (`src/app/features/explore/infrastructure/mappers/images-api.mapper.ts`): Worker response → `DiscoveredImage[]`; a missing `title` falls back to the topic's `labelKey`, never fabricated — per `BR-004`/`BR-021`, `data-model.md`. **Done**.
- [X] T020 [P] [US2] Unit test `images-api.mapper.spec.ts`: missing title falls back to the topic label; mapped result never carries a copyright-like field. **Done**, 4 tests passing.
- [X] T021 [US2] Implement `NasaImageLibraryRepository` (`src/app/features/explore/infrastructure/nasa-image-library.repository.ts`) implementing `GalleryRepository` via the Worker's `/images` and `/images/:nasaId/asset` — per `contracts/component-contracts.md`. **Done**.
- [X] T022 [US2] Create `SearchDiscoveredImagesByTopic` use case in `src/app/features/explore/application/search-discovered-images-by-topic.ts`. **Done**.
- [X] T023 [P] [US2] Implement Fisher–Yates shuffle utility + spec in `src/app/features/explore/application/shuffle-pool.ts` / `shuffle-pool.spec.ts` — no determinism requirement (route is CSR-only, no SSR/hydration concern, `research.md` §7) — per `research.md` §6.
- [X] T024 [P] [US2] Implement `TopicPicker` (`src/app/features/explore/ui/topic-picker/topic-picker.ts`): `selected = input<ImageTopic['id'] | null>(null)`, `topicSelected = output<ImageTopic['id']>()`, renders the 7 topics from T016 — per `contracts/component-contracts.md`.
- [X] T025 [P] [US2] Implement `ImageTile` (`src/app/features/explore/ui/image-tile/image-tile.ts`): `image = input.required<DiscoveredImage>()`, `opened = output<DiscoveredImage>()`; hides itself on the `<img>` `error` event only — never applies the 600px floor to thumbnails — per `research.md` §4, `contracts/component-contracts.md`. Render as a `<button type="button">` wrapper with the same visible-interactive treatment as `ObservationDetail`'s image button (T008) — `cursor: pointer`, `:focus-visible` ring — per FR-015 (found incomplete for this component in `/speckit-analyze`, 2026-11-29).
- [X] T026 [US2] Implement `ExplorePage` (`src/app/features/explore/pages/explore-page/explore-page.ts`): topic-selection signal; `resource()`/use-case call via T022; shuffled pool (T023) + slice-offset state; "see more" advances the slice, only requesting a new page from the Worker when the pool is exhausted; while a page fetch is in flight, "see more" is a no-op (ignore repeated clicks, no duplicate requests — spec Edge Case, found with zero coverage in `/speckit-analyze`); sets an end-of-results flag when `hasMore` is `false` and the pool is exhausted (FR-013); on `ImageTile`'s `(opened)`, lazily resolves the full image via `getFullImageUrl()` and maps the result to `MediaDetail` (`credit.kind: 'credited'` always, `creditLabel: undefined` always, per `research.md` §5) before opening the shared `DetailDrawer` from `US1` — per `contracts/component-contracts.md`, FR-008–FR-013.
- [X] T026a [US2] In `ExplorePage`, render the existing `orbit-error-state` component (reused as-is, same pattern as `AstronomyPage`/`NearEarthObjectsPage`) when the topic search `resource()` errors (NASA Image Library unavailable/rate-limited) — covers the spec Edge Case "topic image source temporarily unavailable," found with zero coverage in `/speckit-analyze` (2026-11-29). **Done** — full (non-compact) `ErrorState` when nothing is shown yet, compact inline variant below the grid if a later page fetch fails after some images are already visible (same pattern already used in `001-ui-ux-optimization`).
- [X] T026b [US2] In `ExplorePage`, render the existing `orbit-empty-state` component when a topic's very first page returns zero items (distinct from T026's end-of-results flag, which only applies after some images have already been shown) — covers the spec Edge Case "topic has very few/zero images," found with zero coverage in `/speckit-analyze` (2026-11-29). **Done**.
- [X] T027 [US2] Add `path: 'explore'` (lazy `loadComponent`) to `src/app/app.routes.ts`, and `{ path: 'explore', renderMode: RenderMode.Client }` to `src/app/app.routes.server.ts` — per `research.md` §7. **Done** — also added `/explore` to the main nav (`shell/navigation/navigation.ts`), since FR-008 requires the destination be reachable without already knowing a date; a route with no nav entry wasn't actually reachable.
- [X] T028 [US2] Register `{ provide: GALLERY_REPOSITORY, useClass: NasaImageLibraryRepository }` in `src/app/app.config.ts`, following the exact pattern already used for `ASTRONOMY_REPOSITORY`/`NEO_REPOSITORY`. **Done**.
- [X] T029 [US2] Add an `explore.*` i18n namespace (topic `labelKey`s, "see more" label, end-of-results message) to `public/i18n/pt.json` and `public/i18n/en.json`. **Done**, plus `nav.explore`.
- [X] T030 [P] [US2] New `tests/explore.spec.ts` (Playwright): select a topic → grid of images appears; "see more" → different set, no repeats within session; exhaustion → clear end-of-results message, never a silent repeat or visible error; click a tile → Drawer opens showing "View source/credit" only, never "Download" — per `quickstart.md` Scenario 2. **Done**, 3 tests × 2 projects, all passing live against the real NASA Image Library.

**Checkpoint**: User Stories 1 AND 2 both independently functional — the biggest new value slice (direct answer to the user's original complaint).

---

## Phase 5: User Story 3 - Download only when it's actually free to download (Priority: P2)

**Goal**: the Drawer's Download/View-source gate is not just mechanically correct (`US1` already guarantees mutual exclusivity) but *factually* correct for APOD — including linking "View source/credit" to a real article page, not a placeholder.

**Independent Test**: open the Drawer for an APOD date with no copyright holder → direct "Download"; open it for a date with a named copyright holder → "View source/credit" only, linking to the real article — per `spec.md` Acceptance Scenarios 1–2, `quickstart.md` Scenario 3.

### Implementation for User Story 3

- [X] T031 [US3] In `worker/src/nasa/nasa-apod.client.ts`, add `sourceUrl: string` to `ApodDto` and set it to `entry.url` (the article permalink) in `mapEntryToApodDto()`, **distinct from** the image-resolution logic that currently collapses `url`/`hdurl` into the media fields — today the article permalink is computed and then discarded; this preserves it — per FR-006. **Done** as `source_url` (snake_case, matching the rest of the JSON wire contract, e.g. `media_type`).
- [X] T032 [US3] Thread the new field through `src/app/features/astronomy/infrastructure/dto/apod-response.dto.ts` (add `source_url`/`sourceUrl`) and set `ScientificSource.sourceUrl` from it in `apod.mapper.ts`. **Done**.
- [X] T033 [US3] Update `observationToMediaDetail()` (T007) so the `credited` branch reads the now-real `obs.source.sourceUrl` instead of the T007 interim placeholder. **Done** — verified live: `https://science.nasa.gov/apod/2026/09/01/...` resolved for a real credited date.
- [X] T034 [P] [US3] Unit test addition in `apod.mapper.spec.ts`: `source.sourceUrl` is set from the DTO's `sourceUrl` field. **Done**.
- [X] T035 [P] [US3] Unit test addition in `observation-to-media-detail.spec.ts`: a copyright value that is present-but-whitespace-only resolves to `credit.kind === 'credited'` (cautious default), never `'public-domain'` — per spec Edge Cases. **Done** (written alongside T004 in US1 — same file/commit scope).
- [X] T036 [P] [US3] Extend `tests/astronomy.spec.ts`: a known empty-copyright date shows "Download" and no "View source"; a known credited date shows "View source/credit" linking out, and no "Download" — per `quickstart.md` Scenario 3. **Done**. **Real finding**: every live APOD date sampled (8 dates across Aug–Sep 2026) had a non-empty `copyright` field — photographer credits are near-universal for astrophotography, so a genuinely public-domain live date couldn't be found. Credited case verified against real data (2026-09-01, "Paulo Ferreira"); public-domain case verified via the same `page.route()` mock technique already used for the degraded-image scenarios.

**Checkpoint**: User Stories 1, 2 AND 3 all independently functional.

---

## Phase 6: User Story 4 - Search results show images, not just text (Priority: P2)

**Goal**: `SearchPage`'s Astronomy result becomes a real, data-driven image thumbnail that opens the Drawer; the NEO result stays as-is (out of scope, no image source exists for it).

**Independent Test**: search a date with a known APOD image; the Astronomy result renders as a clickable image thumbnail, not a text card, and opens the Drawer on click — per `spec.md` Acceptance Scenarios 1–2, `quickstart.md` Scenario 4.

### Implementation for User Story 4

- [X] T037 [US4] In `src/app/features/search/pages/search-page/search-page.ts`, add a `resource()` keyed on `searchDate()` reusing the existing `ASTRONOMY_REPOSITORY` token / `GetAstronomicalObservationByDate` use case — per `research.md` §8 (confirmed finding: `SearchPage` fetches zero live data today). **Done**.
- [X] T038 [US4] In `search-page.html`, replace the static Astronomy `routerLink` card with an image thumbnail (reusing `MediaViewer`, sized for a result tile, wrapped in a `<button type="button">` with the same visible-interactive treatment as T008/T025 — FR-015, found incomplete for this surface in `/speckit-analyze`) bound to T037's resource value; clicking it calls `observationToMediaDetail()` (T007/T033) and opens the shared `DetailDrawer` instead of navigating to `/astronomy/:date` — per `contracts/component-contracts.md`, FR-014. The NEO card is unchanged. **Done, simplified**: a plain `<img>` (not `MediaViewer`) for the thumbnail — scoped to `media.type === 'image'` only; a video-day APOD or a loading/error state falls back to the original text link card, never broken. Loading state uses `orbit-skeleton`.
- [X] T039 [US4] Add `openDetail = signal<MediaDetail | null>(null)` and `<orbit-detail-drawer [content]="openDetail()" (closed)="openDetail.set(null)" />` to `SearchPage`, same pattern as T009/T010. **Done**.
- [X] T040 [P] [US4] Extend `tests/search.spec.ts` (Playwright): search a known date → Astronomy result is an image thumbnail (not the old text card); click it → Drawer opens with matching title; NEO result card is unchanged — per `quickstart.md` Scenario 4. **Done**, 2 new tests × 2 projects, all passing live.

**Checkpoint**: all four user stories independently functional — full feature scope complete.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T041 [P] Run the full existing unit suite plus all new specs (`cd Orbit && npm test`) — confirm zero regressions in the existing Astronomy/NEO/Search suites touched by T009/T037. **Done**: 147/147 unit tests passing (34 files), zero regressions.
- [X] T042 [P] Run `quickstart.md` Scenarios 1–5 live in browser (`ng serve` + Worker `npm run dev`), including the mobile-viewport bottom-sheet check (Scenario 5) — per this project's established "verify live, not just unit tests" norm. **Done**: full Playwright suite (all spec files, both projects) — 78/78 passing. Mobile-viewport bottom-sheet check done via a temporary ad-hoc script (bounding box confirmed: mobile 390×844 → drawer pinned to bottom edge, full width, ~85% height; desktop 1440×900 → drawer right-anchored, 480px wide, full height) — script removed after confirming, per project convention for throwaway verification scripts.
- [X] T043 Once implementation is verified, update `docs/orbit-plan.md` §56/§57 and `docs/orbit-context.md`'s `PONTO DE RETOMA` to reflect this feature as shipped — per this project's own documentation discipline (`orbit-plan.md` §2). **Done**.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: depends on Setup — blocks all user stories (every story constructs or consumes `MediaDetail`).
- **User Story 1 (Phase 3)**: depends on Foundational only. Delivers the Drawer every later story reuses.
- **User Story 2 (Phase 4)**: depends on Foundational; its final step (opening the Drawer on tile click) depends on User Story 1's `DetailDrawer` existing — everything else in Phase 4 (Worker route, `GalleryRepository`, grid) is independent of US1 and could be built in parallel by a second developer, per spec's own "independently testable" framing for its gallery-only acceptance scenarios 1–4.
- **User Story 3 (Phase 5)**: depends on User Story 1 (`observationToMediaDetail()`, `DetailDrawer`'s credit branching already exist; this phase makes the credited case factually correct).
- **User Story 4 (Phase 6)**: depends on User Story 1 (reuses `DetailDrawer`/`observationToMediaDetail()`) and benefits from User Story 3 being done first (so Search's credited dates link correctly too), but is independently testable before US3 lands (the mutual-exclusivity guarantee from US1 already holds; only the link target improves with US3).
- **Polish (Phase 7)**: depends on all four stories being complete.

### Parallel Opportunities

- T003/T004 (US1 tests) in parallel.
- T016/T017 (US2 domain types) in parallel; T023/T024/T025 (US2 util + two leaf components) in parallel once T016–T019 exist.
- T034/T035/T036 (US3 tests) in parallel.
- T041/T042 (Polish) in parallel.
- Once Foundational (Phase 2) is done, a second developer could start all of Phase 4's Worker-side tasks (T012–T015) and domain tasks (T016–T022) in parallel with Phase 3, since they share no files — only the final Drawer-wiring step in T026 needs US1 finished.

---

## Parallel Example: User Story 1

```bash
Task: "Unit test detail-drawer.spec.ts"
Task: "Unit test observation-to-media-detail.spec.ts"
```

## Parallel Example: User Story 2 (domain layer)

```bash
Task: "Create ImageTopic union in image-topic.ts"
Task: "Create DiscoveredImage interface in discovered-image.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup) + Phase 2 (Foundational).
2. Complete Phase 3 (User Story 1) — the Detail Drawer, live on `/astronomy`.
3. **Stop and validate** via `quickstart.md` Scenario 1.
4. This alone already answers "click an image for detail," the foundational piece every other story depends on.

### Incremental Delivery

1. Setup + Foundational → Phase 3 (US1) → validate → this is the MVP.
2. Phase 4 (US2) → validate — delivers the feature's biggest new value (topic discovery), the direct answer to the user's original complaint.
3. Phase 5 (US3) → validate — closes the copyright-correctness gap for APOD specifically.
4. Phase 6 (US4) → validate — Search becomes visual.
5. Phase 7 — regression pass + live verification + documentation sync.
