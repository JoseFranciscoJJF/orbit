# Component Contracts: Image Discovery & Detail Drawer

Angular component APIs for the new/modified presentation surface. HTTP contract covered separately in `images-api-contract.md`.

## New (shared, `shared/ui/detail-drawer/detail-drawer.ts`)

```ts
@Component({ selector: 'orbit-detail-drawer', ... })
export class DetailDrawer {
  readonly content = input<MediaDetail | null>(null); // null/absent = closed
  readonly closed = output<void>();
}
```

- **Contract**: renders nothing when `content()` is `null`; otherwise calls the native `<dialog>`'s `showModal()` and renders `content()`'s image (via the existing `MediaViewer`, reused as-is — full 600px quality gate applies here, research.md §4), title, explanation, `content().creditLabel` as plain text when present (independent of which action is shown — FR-002, added in `/speckit-analyze`), and a Download **or** View-source action switched on `content().credit.kind` (data-model.md `MediaDetail`).
- **Consumers from day one**: `AstronomyPage`/`ObservationDetail` (click the daily image), `SearchPage` (click an Astronomy result thumbnail), `ExplorePage` (click any topic grid image) — three consumers at design time, same `BR-100` "born in `shared/` is justified" reasoning already used for `FallbackImage` in `001-ui-ux-optimization`.
- **Non-goals**: no internal data-fetching — callers are responsible for resolving a full `MediaDetail` (including, for `DiscoveredImage`, the lazy full-resolution fetch from `images-api-contract.md`'s `/images/:nasaId/asset`) *before* setting `content()`. Keeps the Drawer a pure presentational component, consistent with `MediaViewer`'s own existing non-goals.
- **Accessibility**: native `<dialog>`'s `showModal()` provides focus trap + ESC-to-close + `role="dialog"` semantics for free (research.md §1); component only needs to return focus to the triggering element on `closed`, which Angular CDK-free projects of this kind handle by having the caller re-focus its own trigger element on the `(closed)` output — no extra ARIA wiring needed beyond what `<dialog>` already provides.

## New (feature-local, `features/explore/ui/topic-picker/topic-picker.ts`)

```ts
@Component({ selector: 'orbit-topic-picker', ... })
export class TopicPicker {
  readonly selected = input<ImageTopic['id'] | null>(null);
  readonly topicSelected = output<ImageTopic['id']>();
}
```

- **Contract**: renders the 7 closed topics (data-model.md `ImageTopic`) as selectable controls; purely presentational, the static topic→query translation table (research.md §9) lives in the page/service layer, not here.

## New (feature-local, `features/explore/ui/image-tile/image-tile.ts`)

```ts
@Component({ selector: 'orbit-image-tile', ... })
export class ImageTile {
  readonly image = input.required<DiscoveredImage>();
  readonly opened = output<DiscoveredImage>();
}
```

- **Contract**: renders `image().thumbnailUrl`; on load failure (`error` event, not the 600px floor — research.md §4), hides itself from the grid rather than showing a broken `<img>`. Clicking emits `opened` with the full `DiscoveredImage` — the page (not this component) resolves the lazy full-resolution asset and maps to `MediaDetail` before handing it to `DetailDrawer`.

## New (feature-local page, `features/explore/pages/explore-page/explore-page.ts`)

- Owns: selected topic signal, the fetched+shuffled `DiscoveredImage[]` pool and current slice offset (research.md §6), the currently-open `MediaDetail | null` passed to `DetailDrawer`, and the end-of-results flag (FR-013).
- Calls the new `SearchDiscoveredImagesByTopic` use case (`features/explore/application/`), which depends on a new `GALLERY_REPOSITORY` token/`GalleryRepository` interface (`features/explore/domain/gallery.repository.ts`) — same Repository/Provider-Adapter shape as `AstronomyRepository`/`NeoRepository`, implemented by `NasaImageLibraryRepository` (`features/explore/infrastructure/`) calling the Worker's `/images` route.

## Modified: `SearchPage` (`features/search/pages/search-page/search-page.ts`)

- **New behavior, not a new `@Input`/`@Output`**: adds a `resource()` call reusing the existing `ASTRONOMY_REPOSITORY` token and `GetAstronomicalObservationByDate` use case (research.md §8) to fetch the real observation for `searchDate()`.
- **Template change**: the existing static Astronomy `routerLink` card (`search-page.html`) is replaced by an `ImageTile`-equivalent thumbnail (reusing `ImageTile`'s presentational pattern, or `MediaViewer` directly sized smaller — implementation detail for `/speckit-tasks`) that opens `DetailDrawer` on click instead of navigating to `/astronomy/:date`. The NEO card is unchanged (still a static link card — NEO out of scope, per spec Assumptions).

## Modified: `app.routes.ts` / `app.routes.server.ts`

- New lazy route `path: 'explore'` → `ExplorePage`.
- New server-route entry: `{ path: 'explore', renderMode: RenderMode.Client }` (research.md §7).

## Modified: `app.config.ts`

- New provider: `{ provide: GALLERY_REPOSITORY, useClass: NasaImageLibraryRepository }`, following the exact pattern already used for `ASTRONOMY_REPOSITORY`/`NEO_REPOSITORY`.
