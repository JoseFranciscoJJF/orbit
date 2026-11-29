# Research: Image Discovery & Detail Drawer

Source material already validated before this plan: `docs/orbit-plan.md` §56 (direction + NASA Image Library validation), §45 (APOD migration — same Provider Adapter pattern this feature extends to a new provider). This file resolves the remaining technical unknowns against the **real current codebase** (read directly, not from memory of docs).

## 1. Detail Drawer implementation — native `<dialog>`, not CDK Overlay

**Decision**: Build the shared Detail Drawer on the native HTML `<dialog>` element (`showModal()`/`close()`), styled via CSS to render as a side panel (desktop) or bottom sheet (mobile, per FR-016) using a single media-query breakpoint, no separate component per viewport.

**Rationale**: `<dialog>` gives focus trapping, `::backdrop`, and Escape-to-close natively, which is exactly what FR-003/FR-004 require — zero new runtime dependency, consistent with the project's own precedent (`001-ui-ux-optimization` explicitly rejected Angular CDK/Material "deliberately", confirmed in `specs/001-ui-ux-optimization/plan.md` Technical Context). Evergreen Chromium/Firefox/Safari (this project's stated Target Platform) all support `<dialog>` fully.

**Alternatives considered**:
- Angular CDK Overlay/Dialog — rejected again, same reasoning as 001: no CDK/Material anywhere in the codebase today (`src/app` has zero CDK imports, confirmed), and this feature doesn't need anything `<dialog>` can't do.
- Hand-rolled `<div>` + manual focus-trap + manual ARIA — rejected: strictly more code than `<dialog>` for an equivalent (worse, hand-maintained) result.

## 2. Mobile vs desktop drawer presentation (FR-016)

**Decision**: One `<dialog>`-based component, two CSS presentations switched at the existing `$breakpoint-md` token (`src/styles/_tokens.scss`, already used by `MediaViewer`/`FallbackImage` for their own desktop/mobile split — reused, not duplicated): below the breakpoint, the dialog is pinned to the bottom edge, full width, max-height ~85vh, slide-up transition; at/above the breakpoint, it is a right-anchored side panel, fixed width (~480px), full height.

**Rationale**: Matches the auto-accepted Clarification in `spec.md` (bottom sheet on mobile) while reusing the exact breakpoint convention already established for `MediaViewer`'s own hero-image mobile/desktop split — no new breakpoint invented.

**Alternatives considered**: full-screen modal on mobile (rejected per spec Clarification — loses context of the gallery/search grid behind it, which a bottom sheet preserves per BR-092 mobile-first intent).

## 3. NASA Image and Video Library (`images-api.nasa.gov`) integration shape

**Decision**: New Worker route `GET /images?topic=<id>&page=<n>`, new adapter `worker/src/nasa/nasa-image-library.client.ts`, following the exact Provider Adapter shape already used by `nasa-apod.client.ts`/`nasa-neo.client.ts` (fetch → map DTO → throw `{status}`-tagged `Error` on failure, no API key required — confirmed public, keyless per `plan.md` §56.3).

Two real API calls are involved per discovered image, not one:
1. `GET images-api.nasa.gov/search?q=<query>&media_type=image&page=<n>&page_size=100` — returns up to 100 items per page; each item's own `links[].href` is a **small thumbnail** (NASA serves ~400px-wide thumbnails from search results, not the original asset).
2. `GET images-api.nasa.gov/asset/{nasa_id}` — only called **lazily, on-demand**, when a user actually opens the Detail Drawer for one specific image; returns a manifest of renditions (`~orig`, `~large`, `~medium`, `~small`, `~thumb`) from which the adapter picks the largest available as the drawer's full-resolution image.

**Rationale**: Calling the asset endpoint for all 100 search results up front would be 100 extra HTTP calls per topic load — expensive, slow, and unnecessary, since only one image at a time is ever opened in the drawer. Fetching the manifest lazily, only for the clicked image, keeps the Worker a thin stateless proxy (no new infra) and matches how `MediaViewer`/`FallbackImage` already treat "the one image currently being shown" as the only thing that needs a quality decision.

**Alternatives considered**: pre-resolving full-res URLs for the whole batch server-side (rejected — N+1 cost for images that may never be opened); using only the search thumbnail everywhere, including the drawer (rejected — thumbnails are consistently below the existing 600×600 quality floor, see §4 below, so the drawer would almost always show a degraded image).

## 4. Image-quality gate reuse (FR-012) — two tiers, not one

**Decision**: Reuse the *existing mechanism* (`HTMLImageElement.naturalWidth/naturalHeight` checked against the established 600px floor, `MediaViewer`'s `MIN_QUALITY_DIMENSION`) but apply it at two different points:
- **Grid tiles** (topic gallery, Search thumbnails): a lighter check — an image is dropped from the visible set only on an actual load failure (`<img>` `error` event), not on the 600px floor. NASA's own search thumbnails are intentionally small (~400px) by design, not degraded; applying the hero-image floor to them would incorrectly reject essentially all of them.
- **Detail Drawer's single large image** (any source — APOD hero, or a Discovered Image's lazily-resolved full-resolution asset): the existing 600×600 floor applies exactly as already implemented in `MediaViewer`, swapping to `FallbackImage` on failure, unchanged.

**Rationale**: this is a direct, literal reading of why the 600px floor exists (`specs/001-ui-ux-optimization/research.md` §4 — distinguishing "a real photo, shown small on purpose" from "a broken/degraded asset shown at full size") — a small thumbnail is the former, not the latter. FR-012's intent (never show broken/degraded, reuse the existing gate) is satisfied by applying the *right* existing mechanism per context, not by misapplying one mechanism everywhere.

**Alternatives considered**: applying the 600px floor uniformly to thumbnails too (rejected — would make the topic gallery appear almost permanently empty, contradicting SC-002).

## 5. Copyright/credit gate for Discovered Images (FR-005/006/007) vs. APOD

**Decision**: For Discovered Images (topic gallery, Search-via-gallery), the Detail Drawer **always** shows "View source/credit", never "Download" — it does not attempt to parse a `copyright`-equivalent field from the NASA Image Library response.

**Rationale**: APOD's existing `ScientificSource.copyright` (confirmed in `src/app/features/astronomy/domain/scientific-source.ts`) is a single, clean, already-normalized field — "absent is valid, never invent" (`BR-004`/`BR-021`). The NASA Image Library's metadata has no equivalent single clean field; credit information is inconsistently present across `photographer`/`secondary_creator`-style fields depending on the item and center. Spec's own edge case ("ambiguous copyright value → resolve to the more cautious behavior, never Download") generalizes directly: since reliable public-domain status can't be asserted per Discovered Image the way it can for APOD, the cautious default applies to *all* of them. This keeps FR-005/006/007 fully correct without inventing a parsing heuristic the data doesn't reliably support.

**Alternatives considered**: best-effort field sniffing across known NASA Image Library credit fields (rejected — inconsistent across centers/items per NASA's own documentation, would produce false "Download" offers for images that are not actually confirmed public domain, violating the same principle BR-004/021 already protects for APOD).

## 6. Pool + "see more" mechanism (FR-010/FR-011/FR-013)

**Decision**: Client-side only, no new server infra. On selecting a topic, the Angular side issues one Worker request for page 1 (up to 100 items), shuffles the batch once (Fisher–Yates) in a small feature-local service, and "see more" advances through the already-shuffled, already-fetched batch in fixed-size slices (e.g. 12–20 at a time, matching a grid's visual density). A new page is only requested from the Worker when the shuffled batch is exhausted; if the Worker reports no further pages (NASA's own `metadata.total_hits` exhausted), "see more" shows the end-of-results message required by FR-013 instead of repeating or erroring.

**Rationale**: this is exactly the "pool + shuffle" option already recommended and left open in `plan.md` §56.3/§56.4, now resolved as the implementation: no Cloudflare KV or any other new binding exists in `worker/wrangler.toml` today (confirmed — only `NASA_API_KEY` is configured), and introducing one just to cache a shuffled pool server-side isn't justified by this feature's needs. Keeping the shuffle client-side also means the Worker stays a stateless, per-request adapter — identical in shape to the existing `apod`/`neo` routes, not a new kind of backend component.

**Alternatives considered**: server-side pool cached in Workers KV (rejected — new infra/binding for no measured need); pure pagination, one NASA request per "see more" click (rejected per `plan.md` §56.3 trade-off table — more network round-trips, no improvement in perceived randomness over shuffle).

## 7. Rendering strategy for the new topic-exploration route

**Decision**: `RenderMode.Client` (CSR) for the new `/explore` route in `src/app/app.routes.server.ts` — no SSR, no prerender.

**Rationale**: `BR-077`/`BR-078` (hybrid rendering; SSR is not a universal obligation) are explicit about weighing "request amplification" and "provider cost" per route. This route's entire value (pool fetch + client shuffle + repeated "see more") is a client-driven interaction loop; running the initial NASA batch fetch server-side on every SSR request would both slow first paint (NASA Image Library latency is unmeasured and not a committed SLA) and multiply provider requests for a page that has no stable, crawlable "canonical" content the way a specific date's APOD does. `plan.md` §45 already names exactly this concern ("Limite de invocações de função do Vercel") as a live risk — CSR for this route avoids adding to it. `orbit-plan.md`'s own architecture notes already anticipated an interactive, CSR-rendered "Explorer"-type route for this reason (§45, rendering mitigation bullet).

**Alternatives considered**: `RenderMode.Server` with only page 1 rendered server-side (rejected — still pays one NASA round-trip per visit server-side for content that isn't SEO-critical the way `/astronomy` is; this route's content is also not deep-linkable per image today, so there is no specific URL needing to be crawlable).

## 8. Search page becoming data-driven (FR-014)

**Finding (not assumed — confirmed by reading the real file)**: `search-page.html`/`search-page.ts` today render **zero live data** — the "cards" are static `routerLink` navigation cards with hardcoded i18n copy, built entirely from the searched date string, with no `resource()` call and no repository injected. FR-014 ("Search shows image thumbnails, not text-only cards") therefore requires `SearchPage` to actually fetch the Astronomy observation for the searched date — not just restyle existing markup.

**Decision**: `SearchPage` gets a `resource()` call reusing the existing `GetAstronomicalObservationByDate` use case and `ASTRONOMY_REPOSITORY` token (already provided in `app.config.ts`) — identical pattern to `AstronomyPage`'s own loader, just triggered by the search date instead of a route param. The NEO card stays a static link card (per spec Assumption — NEO has no image, explicitly out of scope).

**Rationale**: reuses an existing, already-tested use case and DI token; zero new Application-layer code for the Astronomy half of Search.

**Alternatives considered**: a new combined "search result" use case (rejected — no new query shape needed; `GetAstronomicalObservationByDate` already does exactly this lookup).

## 9. Topic enum → NASA Image Library query translation

**Decision**: A static, feature-local lookup table (plain object/array, no i18n runtime involvement) mapping each of the 7 `ImageTopic` ids (`spec.md` FR-009, auto-accepted Clarification) to an English search string tuned by hand, e.g.:

| Topic id | Search query |
|---|---|
| `moon` | `moon lunar surface` |
| `mars` | `mars rover surface` |
| `sun` | `sun solar flare corona` |
| `aurora` | `aurora borealis northern lights` |
| `jupiter` | `jupiter great red spot` |
| `venus` | `venus planet surface` |
| `milky-way` | `milky way galaxy night sky` |

Each lookup also carries a user-facing display label key (i18n, PT/EN — consistent with every other user-facing string in the app) separate from the raw query string (never shown to the user).

**Rationale**: resolves the "camada de filtro" the user asked for in `plan.md` §56.3 — curated multi-word queries reduce noise from NASA Image Library's generic (non-astronomy) content far better than a single bare keyword per topic. Static and hand-tuned is sufficient for a fixed 7-topic v1 set; no translation service or dynamic query-generation is justified.

**Alternatives considered**: literal word-for-word translation of the Portuguese topic name (rejected — explicitly named in `plan.md` §56.3 as producing poor results; e.g. "lua" → "moon" alone is too broad and returns conference-room/portrait noise mixed in).
