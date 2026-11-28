# Research: UI/UX Optimization & Visual Scalability

All items below were open questions after `/speckit-clarify`; each is resolved here by grounding in the actual codebase (read directly, not assumed) rather than by further user questions.

---

## 1. Breakpoint values: reconcile spec's 768/1200 with existing tokens

**Finding**: `src/styles/_tokens.scss` already defines a 4-tier SCSS breakpoint scale — `$breakpoint-sm: 640px`, `$breakpoint-md: 1024px`, `$breakpoint-lg: 1280px`, `$breakpoint-xl: 1536px` — with a comment explaining why they're SCSS variables and not CSS custom properties ("media queries não os leem de forma fiável"). **These tokens are currently unused everywhere** — every existing media query in the codebase (`header.scss`, `navigation.scss`, `observation-detail.ts`) hardcodes a literal `max-width: 639px` instead of referencing `$breakpoint-sm`.

**Decision**: Use the existing token scale, not the spec's literal 768px/1200px. Map the spec's three conceptual tiers onto it:
- Mobile: `< $breakpoint-sm` (640px)
- Tablet: `$breakpoint-sm` to `$breakpoint-md - 1` (640–1023px)
- Desktop: `>= $breakpoint-md` (1024px), with `$breakpoint-lg` (1280px) available as a further "wide desktop" step if a 3-tier grid (vs. 4-column) distinction is useful for `/near-earth-objects`.

**Rationale**: Introducing a second, parallel breakpoint system (768/1200) alongside an existing, deliberately-designed one (640/1024/1280/1536) would be exactly the kind of inconsistency this feature exists to remove. The spec's clarification answer was accepted automatically (no user response within 60s) with the stated goal of "a standard trio" — reusing the project's own existing standard trio-plus-one satisfies that intent better than inventing new numbers, and keeps the long-standing-but-dormant tokens from going unused for a second multi-month stretch.

**Alternatives considered**: Literal 768/1200 as written in the spec — rejected, would create two competing breakpoint systems in the same codebase. Angular CDK `BreakpointObserver` — rejected, new dependency with no functional gain over plain CSS media queries for this use case (see §4).

---

## 2. Grid implementation for `/near-earth-objects`

**Finding**: `NearEarthObjectsPage` currently renders `<orbit-stack gap="var(--space-3)"> @for (neo of sortedNeos()) { <orbit-neo-card /> } </orbit-stack>`. `Stack` (`shared/ui/stack/stack.ts`) is a thin `display:flex; flex-direction: column` wrapper — it has no grid mode, confirming the audit finding (identical single-column layout at every width, cards only stretching).

**Decision**: Do not extend `Stack` with a grid mode (mixing flex-direction and grid responsibilities in one component conflates two different layout primitives). Instead, replace the outer `orbit-stack` around the `@for` in `near-earth-objects-page.ts` with a new, narrowly-scoped `.orbit-neo-grid` class (plain CSS Grid, `display:grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr))`, `gap: var(--space-4)`), defined inline in that page's own styles (it's a single-page concern today — per `BR-100`, this does **not** get promoted to `shared/` since `Stack` already exists as the general-purpose stacking primitive and this is NEO-specific until a second page needs the same grid).

**Rationale**: `auto-fill`/`minmax` is the standard, dependency-free CSS Grid pattern for "as many cards as fit, never fewer than N, never oversized" — it naturally produces 1 column at mobile widths (container narrower than 280px+gap), 2–3 at tablet, 3–4+ at desktop, without hardcoding column counts per breakpoint (less brittle than explicit `@media` column-count rules, and still satisfies `FR-002`'s "≥2 at tablet, ≥3 at desktop" as an emergent outcome of the math, verifiable by measuring rendered columns at each breakpoint).

**Alternatives considered**: CSS multi-column (`column-count`) — rejected, breaks card internal layout (splits a card's content across columns). Flexbox with `flex-wrap` — rejected, `auto-fill`/`minmax` grid gives more predictable sizing without manual `flex-basis` math per breakpoint.

---

## 3. Astronomy hero image sizing

**Finding**: `MediaViewer`'s image branch is `width:100%; height:auto` with no `aspect-ratio` or `min-height` reservation beyond `.orbit-media-viewer--image { min-height: 200px }`. `Container` (default, used by `AstronomyPage`) caps at `max-width: 960px` — this is *why* the hero looked boxed-small in the audit even for a genuinely large real photo: the image's rendered width is hard-capped at 960px regardless of viewport, and height just follows the image's natural aspect ratio from there.

**Decision**: Two independent changes, composed: (a) `AstronomyPage` switches `<orbit-container>` to `<orbit-container size="wide">` (already exists, 1280px cap, zero new code) for the hero-bearing route only; (b) `MediaViewer`'s image wrapper gets a `min-height` expressed as `min(70vh, <some sane cap>)` at desktop widths (`$breakpoint-md+`), with `object-fit: cover` so varying source aspect ratios don't distort — satisfying the "~60–70% of viewport height" clarification answer without forcing every image into one fixed aspect ratio.

**Rationale**: `Container`'s `wide` variant already exists and is unused by Astronomy today (confirmed by reading `astronomy-page.ts`) — reusing it is the smallest possible change that unblocks real width. The height rule is additive CSS only; `MediaViewer` is shared by both Astronomy (photo) and any future video use, so `object-fit: cover` on the image branch only (not touching the video/iframe branch) keeps the video path unaffected.

**Alternatives considered**: A dedicated full-bleed hero component outside `Container` entirely (edge-to-edge, ignoring the content column) — rejected for now as a larger visual redesign than this feature's scope (`SC-001`'s "<20% unused space" target doesn't require full-bleed, just proportional use); can be revisited as a later, separate idea if desired.

**Addendum (found during `/speckit-analyze`, 2026-11-27)**: `Container size="wide"` alone is **not sufficient** for `/about` and `/search`. Both pages have their own page-wrapper-level `max-width` independent of `Container`: `about-page.scss` has `.orbit-about { max-width: 65ch; }` and `search-page.scss` has `.orbit-search { max-width: 56ch; }` — applied to the *entire* section wrapper (headings, quote blocks, links, form controls), not just running prose. Since 65ch/56ch is already ≤ `Container`'s current *default* (960px), widening `Container` to `size="wide"` (1280px) changes nothing visible on either page — the inner wrapper caps it first. `observation-detail.ts` (Astronomy) already does this correctly: no `max-width` on the outer `.orbit-obs` wrapper, only on `.orbit-obs__explanation` (the paragraph specifically, 72ch). **Corrected decision**: for About and Search, remove the blanket `max-width` from `.orbit-about`/`.orbit-search` and apply 65ch/56ch only to the actual prose-bearing children — mirroring the already-correct Astronomy pattern — in addition to switching `Container` to `size="wide"`.

**Addendum 2 (found during `/speckit-analyze`)**: `/near-earth-objects` was missed entirely — `near-earth-objects-page.ts` keeps the *default* `<orbit-container>` (960px); only the grid class (§2 above) was planned inside it. For `SC-001` to hold on this page too, and to let the grid actually reach 3–4 columns at desktop width, its `Container` must also switch to `size="wide"`, same as Astronomy.

---

## 4. Image-quality gate without blocking paint / introducing CLS (`FR-004`, `FR-011`)

**Finding**: `MediaViewer`'s `<img>` already uses `loading="lazy"` and a `(load)="onLoad()"` handler that toggles a CSS opacity fade-in (`is-loaded` class) — there is already a natural "defer visual commitment until loaded" pattern in place to build on.

**Decision**: Extend the existing `onLoad()` handler (not a separate pre-check/`Image()` preload, which would duplicate the request) to additionally read `event.target.naturalWidth`/`naturalHeight` at the moment the browser fires `load`, compare against the 600×600px threshold, and if below it, swap the signal driving `displayUrl()` to a randomly-selected Fallback Imagery Set path *before* the opacity fade-in transition runs (i.e. the swap happens pre-paint-commit, within the same `load` handler, so the user never sees the bad asset flash — only ever the final, resolved image fades in). Because the fallback images are a fixed, known, pre-sized local asset set, their dimensions can be hardcoded/known ahead of time to avoid a second layout shift.

**Rationale**: This reuses the existing load-and-fade mechanism exactly as designed (no new component lifecycle to coordinate), satisfies `FR-011` (no CLS — the swap happens before the element is ever visually committed, during the same already-deferred paint), and avoids the extra network round-trip a `new Image()` preload-then-compare approach would cost.

**Alternatives considered**: Server-side (BFF) validation of image dimensions before responding — rejected, would require fetching and inspecting image bytes in the Worker (new complexity, latency cost on every request, and out of scope per the spec's Assumption that this is a Presentation-layer concern, not a BFF change). Blocking render until a `naturalWidth` check resolves — rejected, that's what `(load)` already is; no separate blocking step needed.

---

## 5. Total-provider-failure handling (`FR-012`/`FR-013`) — coexistence with `ErrorState`

**Finding**: `AstronomyPage` and `NearEarthObjectsPage` both already branch on `resource.error()` to render the existing `<orbit-error-state>` (full-width title + message + retry button, no image). This is the component that must be visually demoted (not removed) per the clarification answer.

**Decision**: When `resource.error()` is true, render the new `FallbackImage` component (wrapping a random Fallback Imagery Set pick + disclosure caption) as the dominant visual in the space the hero/card content would have occupied, with the existing `ErrorState` reduced to a compact inline banner (title + retry link, no large icon/illustration) positioned above or below the fallback image rather than replacing the whole content area.

**Rationale**: Directly implements the clarification answer ("coexiste, discreto... retry continua disponível, só deixa de ser o elemento visual dominante") using components that already exist (`ErrorState` keeps its existing `retry` output contract — only its container/styling context changes, not its API).

**Alternatives considered**: A single new combined component that merges error-state and fallback-image concerns — rejected, keeps `ErrorState`'s existing, tested contract (`retry` output, `BR-098` message mapping) untouched and composes two small components instead of rewriting one.

---

## 6. Fallback Imagery Set: source and format

**Finding**: `plan.md` §23.1 already establishes the project's self-hosted-assets precedent (IBM Plex fonts, `.woff2`, served from `src/styles`/`public`, chosen specifically to avoid external requests/privacy/unpredictable-loading risk).

**Decision**: 5–10 NASA/public-domain images (e.g. from NASA Image and Video Library or existing APOD archive entries already known-good, such as the galaxy-merger photo captured in `astronomy-working.png` during this feature's own audit), pre-compressed (WebP, target <300KB each) and placed under `public/images/fallback/`, referenced by a simple hardcoded array in the new `FallbackImage` component (no manifest/JSON indirection needed for ~5–10 static entries).

**Rationale**: Matches `plan.md` §23.1's existing rationale exactly (self-hosted, no external dependency, predictable loading); WebP keeps the "bundle não" principle intact despite adding image assets; staying under a handful of files means a flat array is simpler and more honest than building a small content-management abstraction for something this size.

**Alternatives considered**: Fetching from an external dedicated image CDN/bucket — explicitly rejected by the user during `/speckit-clarify` (would add a new failure point of the same class this feature protects against).

---

## 7. Native date input locale (`FR-010`)

**Finding**: `search-page.html` uses a plain `<input type="date">` with no `lang`/locale-related attribute. Native date input display format follows the browser/OS locale, which `LOCALE_ID: 'pt'` (an Angular i18n token, unrelated to native HTML form controls) does not influence.

**Decision**: Add `[attr.lang]="'pt'"` to the `<input type="date">` element. Modern evergreen browsers (Chromium, Firefox) respect a per-element `lang` attribute for native date/time input formatting, which is a one-line fix with no new component.

**Rationale**: Cheapest possible fix consistent with "no new dependencies" — avoids replacing a working native control (keyboard accessibility, OS-native date picker UX) with a custom one just to fix formatting.

**Alternatives considered**: Custom date-picker component — rejected as disproportionate to the problem; flagged as a fallback only if the `lang` attribute approach is verified not to work across the project's target browser matrix during implementation (quick manual check, not a new requirement).

**Correction (found during `/speckit-implement`, 2026-11-27)**: verified in Chromium (Playwright) — `lang="pt"` on the `<input type="date">` element has **no effect** on the native widget's display format; it still rendered `11/27/2026` (US) regardless. The `lang` attribute hypothesis does not hold in practice. **Revised decision**: keep the native `<input type="date">` as-is (still the right call for keyboard/a11y/OS-native picker UX — not reverting that part), and add a small PT-formatted read-out next to it (reusing the existing `DatePipe` + `LOCALE_ID: 'pt'` already used everywhere else in the app, e.g. "27 novembro 2026") that updates live as the user picks a date. The native control's own chrome stays whatever the browser/OS renders — that's a known, accepted browser limitation outside the app's control — but the text the user actually reads is PT-consistent, which is what `FR-010` is really asking for.

---

## 8. Mobile header wrap (`FR-006`)

**Finding**: `header.scss` sets `flex-wrap: wrap` at `max-width: 639px` on `.orbit-header`, which has three flex children (`brand`, `orbit-navigation`, `orbit-language-switcher`). `navigation.scss` already gives `.orbit-navigation` its own internal `overflow-x: auto` — but because the *parent* header wraps, the nav claims its full natural (wide) width on its own row, pushing the language switcher to a visually orphaned second line instead of letting the nav shrink and scroll in place.

**Decision**: Remove `flex-wrap: wrap` from `.orbit-header` at the mobile breakpoint; instead give `.orbit-navigation` `flex: 1 1 auto; min-width: 0;` so it participates in the single-row flex layout and shrinks (triggering its existing internal scroll) rather than wrapping, keeping `brand` and `orbit-language-switcher` fixed at the two ends of one row.

**Rationale**: Minimal, targeted CSS fix — no component restructuring, reuses the scroll behavior `navigation.scss` already implements, just lets it actually engage instead of being bypassed by the parent's wrap.

---

## 9. Nav overflow affordance (`FR-007`)

**Finding**: `navigation.scss` hides the scrollbar (`scrollbar-width: none`, `::-webkit-scrollbar { display: none }`) with zero replacement affordance — confirmed in the audit as a real screenshot showing a visible OS-painted scrollbar overlapping content at 390px (likely because Chromium/Playwright's test environment doesn't fully honor the hide in every rendering path), and, independent of that rendering quirk, no indication exists at all that "Sobre" is reachable by scrolling.

**Decision**: Add a CSS-only edge-fade affordance — a `::after` pseudo-element on `.orbit-navigation`'s container, `position: sticky; right: 0`, a `linear-gradient(to right, transparent, var(--color-bg))` mask, shown only via a `:has(+ ...)`-free, pure-CSS scroll-shadow technique (`background-attachment: local` dual-gradient trick, a well-known dependency-free CSS pattern) that fades in only when there's more content to scroll to.

**Rationale**: Zero JavaScript, zero dependency, standard technique; directly answers `FR-007` ("visible affordance... and/or restructure so every item is reachable") without needing to redesign the nav's item set.

**Alternatives considered**: JS-driven scroll-position-based arrow buttons — rejected as unnecessary complexity for a 4-item nav; reordering nav items so "Sobre" always fits — rejected as a workaround that doesn't scale if a 5th nav item is ever added.

---

## 10. Contrast fix for muted label text (`FR-009`)

**Finding**: `_tokens.scss` defines `--color-text-tertiary: #6b7284` — exactly the `rgb(107,114,132)` measured in the audit at 4.19:1 against the page background. This single token is reused across `NeoCard`'s `dt` labels, `ObservationDetail`'s date label, footer provenance text, etc. — a token-level fix propagates everywhere at once.

**Decision**: Lighten `--color-text-tertiary` to a value achieving ≥4.5:1 against `--color-bg` (`#05070c`) — computed target: approximately `#8993a8` (lightness-adjusted, same hue family) reaches ~4.6:1; exact value to be fine-tuned visually during implementation, verified with the same WCAG contrast formula used in the audit, not just eyeballed.

**Rationale**: A single token change fixes every consumer at once (consistent with the project's own token-driven design system philosophy) rather than patching each component's CSS individually.

---

## Summary of decisions requiring no further research

- Zero new npm dependencies confirmed necessary or desirable (grid: plain CSS; image check: native DOM APIs; locale fix: `lang` attribute).
- No BFF/Worker changes — confirmed out of scope, consistent with spec Assumptions.
- No Domain/Application changes — confirmed out of scope.
