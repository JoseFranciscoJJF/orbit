# Data Model: UI/UX Optimization & Visual Scalability

This feature is Presentation-layer only — no Domain entities, no persistence, no BFF/DTO changes. The "data" here is limited to small, static, presentation-level shapes.

## FallbackImageEntry

Represents one curated image in the Fallback Imagery Set (`FR-012`). Not a Domain entity — lives entirely in `shared/ui/fallback-image/`, never crosses into `features/*/domain/`.

| Field | Type | Notes |
|---|---|---|
| `src` | `string` | Path under `public/images/fallback/`, e.g. `/images/fallback/nebula-01.webp` |
| `alt` | `string` | Accessible description of the fallback image itself (not the missing real observation) |
| `width` / `height` | `number` | Known ahead of time (fixed asset set) — used to reserve layout space and avoid CLS (per Research §4) |

**Validation rules**: Set size is small and fixed (~5–10 entries) — no runtime validation needed beyond what TypeScript's type checker already enforces on a hardcoded array literal.

**State transitions**: None — this is static reference data, not a stateful entity.

## MediaViewer presentation state (extended)

`MediaViewer` (`shared/ui/media-viewer/media-viewer.ts`) already has an implicit state machine via its `loaded` signal. This feature adds one branch:

```text
loading → (load event fires)
            ├─ naturalWidth/Height ≥ 600×600 → loaded = true, show real image
            └─ naturalWidth/Height < 600×600 → displayUrl swapped to a random
                                                 FallbackImageEntry BEFORE loaded = true
                                                 (see Research §4 — avoids a second paint/CLS)
```

This state is internal to `MediaViewer`; it does not need to be exposed as a new `@Input`/`@Output` — callers (e.g. `ObservationDetail`) are unaffected by which branch fired.

## Page-level error/fallback composition (Astronomy, NEO)

Not a new entity — a composition rule across existing states, since `FR-012`/`FR-013` change how `resource.error()` is rendered:

```text
resource state           →  what's shown
──────────────────────────────────────────────────────────────
isLoading()              →  Skeleton (unchanged)
error()                  →  FallbackImage (dominant) + compact ErrorState (demoted, retry kept)
!value() (empty)         →  EmptyState (unchanged)
value() present          →  real content (ObservationDetail / NeoCard grid)
```

## Design Tokens (modified, not new)

- `--color-text-tertiary` (`src/styles/_tokens.scss`): value adjusted for WCAG AA (`FR-009`) — same token, new value, propagates to all existing consumers (no consumer code changes needed).
- `$breakpoint-sm` / `$breakpoint-md` / `$breakpoint-lg` (`src/styles/_tokens.scss`): no new tokens — existing values adopted as the real breakpoint source of truth (Research §1), referenced from components that currently hardcode `639px` literals.
