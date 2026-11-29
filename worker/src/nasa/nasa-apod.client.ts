import { Env } from '../env';

export interface ApodDto {
  date: string;
  title: string;
  explanation: string;
  url: string;
  hdurl?: string;
  media_type: 'image' | 'video';
  copyright?: string;
  source_url: string;
  service_version: string;
}

// NASA retired `api.nasa.gov/planetary/apod` (returned a generic "NASA Science"
// placeholder logo for ~every date, confirmed live 2026-11-28 — see
// github.com/nasa/apod-api/issues/184) in favor of this WordPress REST API, effective
// 2026-09-29, with the old endpoint fully shut down 2026-12-01. This file is the entire
// adaptation surface — Domain/Application/Presentation are unaffected (Provider Adapter
// pattern, plan.md §45).
const APOD_BASE = 'https://science.nasa.gov/wp-json/wp/v2/apod-basic';

interface NasaApodEntry {
  date: string;
  title: string;
  media_type: 'image' | 'video';
  explanation: string;
  credit?: string;
  copyright?: string;
  // `url` is an article permalink on this API (NOT an image) — `hdurl` is the real asset.
  url: string;
  hdurl?: string;
}

// `date_from`/`date_to` are the endpoint's real (undocumented in the response body, found
// via an OPTIONS request against the route) query params — and they expect a 6-digit
// YYMMDD shape (matching the site's own internal permalink date format), not ISO-8601.
function toShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return year.slice(2) + month + day;
}

// Runs on the Workers runtime — no DOM, so no innerHTML-based stripping available.
// `explanation`/`credit` now arrive as WordPress-rendered HTML (`<strong>`, `<a>`, `<br>`)
// instead of the old API's plain text; this normalizes back to plain text so the
// Angular-side contract (and `sanitizeExplanation()`'s "Tomorrow's picture" stripping,
// which still applies downstream, unchanged) never has to know the provider changed.
function htmlToPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#8217;|&rsquo;/gi, '’')
    .replace(/&#8216;|&lsquo;/gi, '‘')
    .replace(/&#8220;|&ldquo;/gi, '“')
    .replace(/&#8221;|&rdquo;/gi, '”')
    .replace(/&#8211;|&ndash;/gi, '–')
    .replace(/&#8212;|&mdash;/gi, '—')
    .replace(/^\s*Explanation:\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapEntryToApodDto(entry: NasaApodEntry): ApodDto {
  const isImage = entry.media_type === 'image';
  // This API gives exactly one real asset per entry (`hdurl`) — `url` is an article page
  // for images. No separate "standard vs HD" variant exists, so `hdurl` is left
  // undefined rather than fabricating a second tier that isn't real (never fabricate —
  // orbit-context.md §9).
  //
  // `entry.url` (the article permalink) used to be discarded once `hdurl` was promoted
  // into `url` above — it's preserved here as `source_url` so credited images have a real
  // page to link to for "View source/credit" (FR-006, found missing in /speckit-analyze).
  return {
    date: entry.date,
    title: entry.title,
    explanation: htmlToPlainText(entry.explanation),
    url: isImage ? (entry.hdurl ?? entry.url) : entry.url,
    hdurl: undefined,
    media_type: entry.media_type,
    copyright: entry.credit ? htmlToPlainText(entry.credit) : entry.copyright ? htmlToPlainText(entry.copyright) : undefined,
    source_url: entry.url,
    service_version: 'v1',
  };
}

export async function fetchApod(_env: Env, date?: string): Promise<ApodDto> {
  const url = new URL(APOD_BASE);
  if (date) {
    const shortDate = toShortDate(date);
    url.searchParams.set('date_from', shortDate);
    url.searchParams.set('date_to', shortDate);
  }
  // No API key — this endpoint is a public WordPress REST API (unlike NeoWs, which still
  // needs NASA_API_KEY; see nasa-neo.client.ts).

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error('NASA APOD request failed'), { status: response.status });
  }

  const entries = (await response.json()) as NasaApodEntry[];
  const entry = entries[0];
  if (!entry) {
    throw Object.assign(new Error('No APOD entry found for date'), { status: 404 });
  }

  return mapEntryToApodDto(entry);
}
