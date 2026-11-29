# Data Model: Image Discovery & Detail Drawer

Three new concepts (`spec.md` Key Entities), plus one modification to an existing pattern (none to existing domain classes themselves — `AstronomicalObservation`/`ScientificSource`/`ObservationMedia` are reused unchanged, consumed by the new shared Drawer contract rather than altered).

## ImageTopic

A user-selectable subject for browsing (FR-008/FR-009). Feature-local to the new `features/explore/` (name per Research §7's "Explorer" framing already anticipated in `plan.md` §45) domain — not shared, since nothing outside this feature selects a topic.

| Field | Type | Notes |
|---|---|---|
| `id` | `'moon' \| 'mars' \| 'sun' \| 'aurora' \| 'jupiter' \| 'venus' \| 'milky-way'` | Closed union, matches `spec.md` FR-009's auto-accepted 7-topic v1 set. Adding a topic later is a content change (new union member + translation-table row), not a new feature. |
| `labelKey` | `string` | i18n key for the user-facing name (PT/EN), e.g. `explore.topic.moon`. |

No class/invariants needed — this is a closed, static lookup (Research §9), not user-generated data.

## DiscoveredImage

An image surfaced via topic exploration or Search, distinct from a day-specific `AstronomicalObservation`. Lives in `features/explore/domain/discovered-image.ts`.

| Field | Type | Notes |
|---|---|---|
| `nasaId` | `string` | NASA Image Library's own stable identifier; used as the de-duplication key for the shuffle/seen-set (Research §6) and to request the asset manifest lazily (Research §3). |
| `topicId` | `ImageTopic['id']` | Which topic this result was retrieved for. |
| `thumbnailUrl` | `string` | The small (~400px) rendition returned directly by the search endpoint — used for grid display, never quality-gated against the 600px floor (Research §4). |
| `title` | `string` | From the NASA Image Library item's own title field. Never fabricated if missing — falls back to the topic's display label, same "absent is valid, never invent" principle already applied to `ScientificSource.copyright` (`BR-004`/`BR-021`). |
| `explanation` | `string \| undefined` | From the item's description field, if present. |
| `sourceUrl` | `string` | Deep link to the image's own NASA Image Library detail page (`images.nasa.gov/details/{nasaId}`) — always present, this is what "View source/credit" opens (Research §5: Discovered Images never offer direct Download). |

**Invariant**: no `copyright`-style field exists on this entity at all — by design (Research §5), so there is no risk of a future caller mistakenly branching on a per-item credit check that the underlying data can't reliably support. The Detail Drawer's "always View source for Discovered Images" rule is enforced structurally (the type has nothing to check), not by a runtime flag that could be wrong.

**Resolved lazily, not a field above** — `fullImageUrl: string | undefined`: fetched on-demand only when the Detail Drawer opens for this specific image (Research §3), via the asset-manifest endpoint; not part of the entity as initially listed from search results, to avoid implying it's already available.

## MediaDetail (shared normalized shape for the Detail Drawer)

The unified content contract the Drawer renders (`spec.md` "Detail Panel Content" entity) — lives in `shared/domain/media-detail.ts` since it's the one new concept genuinely shared across Astronomy, Search, and Explore from day one (meets `BR-100`'s 2nd-use-at-design-time exception, same justification already used for `FallbackImage` in `001-ui-ux-optimization`).

| Field | Type | Notes |
|---|---|---|
| `imageUrl` | `string` | The image to render (hero-scaled, reuses existing `MediaViewer` quality gate — Research §4). |
| `title` | `string` | |
| `explanation` | `string \| undefined` | |
| `credit` | `{ kind: 'public-domain' } \| { kind: 'credited'; sourceUrl: string }` | Discriminated union — this *is* the copyright gate (FR-005/006/007), modeled so the Drawer's template can switch on `credit.kind` directly instead of re-deriving "do we show Download or View source" from a raw optional string at the presentation layer. `AstronomicalObservation`'s mapper produces `{ kind: 'public-domain' }` when `source.copyright` is absent/empty and `{ kind: 'credited', sourceUrl: source.sourceUrl ?? <APOD article url> }` otherwise; `DiscoveredImage`'s mapper always produces `{ kind: 'credited', sourceUrl }` (Research §5). |
| `creditLabel` | `string \| undefined` | The human-readable credit text (e.g. `"© Jane Smith"`), **separate from** `credit.kind`'s action-gating role (FR-002 requires both: the action *and* the readable credit text, distinctly — found missing from this model in `/speckit-analyze`, 2026-11-29). `AstronomicalObservation`'s mapper sets this to `source.copyright` whenever present (same text already shown inline today in `ObservationDetail`'s `orbit-obs__provenance` footer); `undefined` when absent (public domain) or when mapping a `DiscoveredImage` (no per-item name is reliably available from NASA Image Library metadata, consistent with `credit` always being `'credited'` there — see `DiscoveredImage`'s own "no copyright field" invariant above). The Drawer renders this text when present, independently of which action button is showing. |

**Mapping responsibility**: each feature maps its own domain type to `MediaDetail` at the point it opens the Drawer (Astronomy/Search map `AstronomicalObservation` → `MediaDetail`; Explore maps `DiscoveredImage` → `MediaDetail`) — the Drawer component itself never imports `AstronomicalObservation` or `DiscoveredImage`, keeping it a pure presentational consumer of one shape, same separation already used by `MediaViewer` (which only knows `ObservationMedia`-shaped inputs, not the whole observation).

## Relationships

```text
AstronomicalObservation ──┐
                           ├─→ (mapped to) ─→ MediaDetail ─→ [Detail Drawer]
DiscoveredImage ───────────┘

ImageTopic ──(selected by user)──→ [Explore page] ──(query, via translation table)──→ NASA Image Library
                                          │
                                          └─(search results)─→ DiscoveredImage[] ──(shuffled, Research §6)──→ grid
```

No persistence layer for any of these — `ImageTopic` is a static compile-time set, `DiscoveredImage` results live only in the Explore page's in-memory session state (shuffle pool), and `MediaDetail` is a transient view-model constructed only while the Drawer is open. Consistent with the project's existing "no database in MVP" decision (`ADR-009`, already cited in `001-ui-ux-optimization/plan.md`).
