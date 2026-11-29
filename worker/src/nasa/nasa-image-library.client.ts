import { Env } from '../env';

const SEARCH_BASE = 'https://images-api.nasa.gov/search';
const ASSET_BASE = 'https://images-api.nasa.gov/asset';
const PAGE_SIZE = 100;

export interface NasaImageLibraryItemDto {
  nasaId: string;
  title: string;
  description: string | undefined;
  thumbnailUrl: string;
  sourceUrl: string;
}

export interface NasaImageLibrarySearchResultDto {
  items: NasaImageLibraryItemDto[];
  hasMore: boolean;
}

interface SearchResponseItem {
  data: { nasa_id: string; title?: string; description?: string }[];
  links?: { href: string; rel: string }[];
}

interface SearchResponse {
  collection: {
    items: SearchResponseItem[];
    metadata: { total_hits: number };
  };
}

interface AssetResponse {
  collection: { items: { href: string }[] };
}

// NASA Image and Video Library is public and keyless (confirmed, plan.md §56.3) — unlike
// NeoWs (nasa-neo.client.ts), no NASA_API_KEY is involved here.
export async function searchImagesByTopic(
  _env: Env,
  query: string,
  page: number,
): Promise<NasaImageLibrarySearchResultDto> {
  const url = new URL(SEARCH_BASE);
  url.searchParams.set('q', query);
  url.searchParams.set('media_type', 'image');
  url.searchParams.set('page', String(page));
  url.searchParams.set('page_size', String(PAGE_SIZE));

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error('NASA Image Library search request failed'), { status: response.status });
  }

  const body = (await response.json()) as SearchResponse;
  const items: NasaImageLibraryItemDto[] = body.collection.items
    .filter((item) => item.data[0]?.nasa_id)
    .map((item) => {
      const data = item.data[0];
      const thumbnail = item.links?.find((link) => link.rel === 'preview')?.href ?? item.links?.[0]?.href;
      return {
        nasaId: data.nasa_id,
        title: data.title ?? '',
        description: data.description,
        thumbnailUrl: thumbnail ?? '',
        sourceUrl: `https://images.nasa.gov/details/${encodeURIComponent(data.nasa_id)}`,
      };
    })
    .filter((item) => item.thumbnailUrl);

  const seenSoFar = page * PAGE_SIZE;
  return { items, hasMore: seenSoFar < body.collection.metadata.total_hits };
}

// Picks the largest available rendition from the asset manifest — the search endpoint
// above only ever returns a small (~400px) thumbnail (research.md §3).
const RENDITION_PREFERENCE = ['~orig', '~large', '~medium', '~small', '~thumb'];

export async function getFullImageUrl(_env: Env, nasaId: string): Promise<string> {
  const response = await fetch(`${ASSET_BASE}/${encodeURIComponent(nasaId)}`);
  if (!response.ok) {
    throw Object.assign(new Error('NASA Image Library asset request failed'), { status: response.status });
  }

  const body = (await response.json()) as AssetResponse;
  const hrefs = body.collection.items.map((item) => item.href);
  if (hrefs.length === 0) {
    throw Object.assign(new Error('No asset renditions found'), { status: 404 });
  }

  for (const suffix of RENDITION_PREFERENCE) {
    const match = hrefs.find((href) => href.includes(suffix));
    if (match) return match;
  }
  return hrefs[0];
}
