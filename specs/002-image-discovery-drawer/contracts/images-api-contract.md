# HTTP Contract: `ORBIT API` — `/images` route

New Worker route, same shape and error contract (`BR-098`) as the existing `/apod` and `/neo` routes (`worker/src/routes/apod.ts`, `worker/src/routes/neo.ts`). This is the only BFF contract change in this feature — `/apod` and `/neo` are untouched.

## `GET /images`

**Query parameters**:

| Param | Required | Notes |
|---|---|---|
| `topic` | yes | One of the 7 closed `ImageTopic` ids (`moon`, `mars`, `sun`, `aurora`, `jupiter`, `venus`, `milky-way`). Validated against the enum server-side — not forwarded as free text. |
| `page` | no (default `1`) | Forwarded to NASA Image Library's own `page` param after the Worker resolves `topic` → its tuned query string (research.md §9). |

**Success response** `200 OK`:

```json
{
  "items": [
    {
      "nasaId": "PIA12345",
      "title": "...",
      "explanation": "...",
      "thumbnailUrl": "https://images-assets.nasa.gov/.../thumb.jpg",
      "sourceUrl": "https://images.nasa.gov/details/PIA12345"
    }
  ],
  "hasMore": true
}
```

- `hasMore` is derived from NASA Image Library's own `collection.metadata.total_hits` vs. `page * page_size` — lets the client (Research §6) know when to stop requesting new pages and show the FR-013 end-of-results message, without the client needing to know NASA's own pagination metadata shape.
- `Cache-Control: public, max-age=3600, s-maxage=3600` — topic search results are not as stable as historical APOD (`max-age=86400` for dated APOD requests) but don't need to be as fresh as "today's APOD" either; a 1-hour edge cache is a reasonable default, consistent with how `apod.ts` already varies cache duration by request shape.

**Error responses** (`BR-098` shape, via the existing `errorResponse()` helper — no new error-formatting code):

| Status | `code` | When |
|---|---|---|
| `400` | `INVALID_TOPIC` | `topic` missing or not one of the 7 known ids. |
| `429` | `PROVIDER_RATE_LIMITED` | NASA Image Library returns 429. |
| `503` | `PROVIDER_UNAVAILABLE` | NASA Image Library unreachable or 5xx. |

## `GET /images/:nasaId/asset`

Called lazily, only when the Detail Drawer opens for a `DiscoveredImage` (research.md §3) — not part of the initial topic batch.

**Success response** `200 OK`:

```json
{ "fullImageUrl": "https://images-assets.nasa.gov/.../orig.jpg" }
```

Resolves NASA Image Library's asset manifest server-side (picks the largest available rendition) so the Angular client never needs to know about the manifest's internal renditions list — same "Worker absorbs provider-specific shape" principle already applied to APOD's `url`/`hdurl` resolution in `nasa-apod.client.ts`.

**Error responses**: same `code` set as above, plus `404` / `PROVIDER_NOT_FOUND` if `nasaId` has no asset manifest.

## Non-goals

- No change to `/apod` or `/neo` response shapes or error codes.
- No new `Env` fields — NASA Image Library is keyless (confirmed, `plan.md` §56.3); `worker/src/env.ts` is unchanged.
- No new Cloudflare binding (KV, D1, etc.) — both routes are stateless, per-request proxies, same as every existing route (research.md §6).
