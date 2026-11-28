# Component Contracts: UI/UX Optimization & Visual Scalability

No HTTP/BFF contracts change in this feature (`BR-061` boundary untouched). The interfaces that matter here are Angular component APIs — this is the frontend-application equivalent of a contract for this feature.

## New: `FallbackImage` (`shared/ui/fallback-image/fallback-image.ts`)

```ts
@Component({ selector: 'orbit-fallback-image', ... })
export class FallbackImage {
  // Why a fallback is showing, drives the disclosure caption copy (i18n key, not raw string)
  readonly reason = input.required<'low-quality' | 'provider-error'>();
}
```

- **Contract**: always renders one randomly-selected `FallbackImageEntry` (internal, not caller-provided) plus a disclosure caption whose wording depends on `reason`. Never accepts a caller-supplied image — selection logic is fully internal, keeping callers simple (`<orbit-fallback-image reason="low-quality" />`).
- **Consumers**: `MediaViewer` (internal swap, `reason="low-quality"`), `AstronomyPage` / `NearEarthObjectsPage` error branches (`reason="provider-error"`).
- **Non-goals**: no `@Output` — this is a passive display component, not interactive (no "try another image" button; that would add state this feature doesn't need).

## Modified: `MediaViewer` (`shared/ui/media-viewer/media-viewer.ts`)

- **No `@Input`/`@Output` signature change** — the quality gate is entirely internal to the existing `onLoad()` handler (Research §4). Existing consumers (`ObservationDetail`) need zero changes to keep compiling and working.
- **Internal behavior change only**: `displayUrl()` computed signal may now resolve to a `FallbackImageEntry.src` instead of `url()`/`hdUrl()` when the quality gate fails.

## Modified: `Container` (`shared/ui/container/container.ts`)

- **No signature change** — `size: input<'default' | 'wide'>('default')` already exists. `AstronomyPage`'s template changes its usage from `<orbit-container>` to `<orbit-container size="wide">`; the component itself is untouched.

## New (page-local, not `shared/`): `.orbit-neo-grid` CSS class

Not a component — a CSS Grid class scoped to `near-earth-objects-page.ts`'s own `styles` array (per `BR-100`, stays local until a second page needs a card grid). No TypeScript contract; the only "interface" is the class name and its children expectation (direct `orbit-neo-card` children, no wrapper elements between grid and cards, so `grid-template-columns` sizing applies directly).

## Modified: `ErrorState` (`shared/ui/error-state/error-state.ts`)

- **No `@Input`/`@Output` signature change** — existing `title`, `message`, `retryLabel` inputs and `retry` output stay exactly as-is (already used correctly per `BR-098`). Only the *calling* template changes (demoted size/position when composed alongside `FallbackImage`), via a new CSS modifier class applied where it's rendered, not inside the component itself.
