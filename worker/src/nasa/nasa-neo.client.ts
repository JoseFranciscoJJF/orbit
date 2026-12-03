import { Env } from '../env';

export interface NeoWsFeedDto {
  near_earth_objects: Record<string, NeoWsObjectDto[]>;
  element_count: number;
}

export interface NeoWsObjectDto {
  id: string;
  name: string;
  absolute_magnitude_h: number;
  estimated_diameter: {
    kilometers: {
      estimated_diameter_min: number;
      estimated_diameter_max: number;
    };
  };
  is_potentially_hazardous_asteroid: boolean;
  is_sentry_object: boolean;
  close_approach_data: NeoWsCloseApproachDto[];
}

export interface NeoWsCloseApproachDto {
  close_approach_date: string;
  relative_velocity: { kilometers_per_second: string };
  miss_distance: { kilometers: string; lunar: string };
  orbiting_body: string;
}

// NeoWs embeds our own api_key query param back into response bodies in more than one
// place — not just the feed's top-level `links.next`/`links.previous` (first fix,
// 2026-12-03), but also a `links.self` on every single object inside
// `near_earth_objects` (found immediately after, same day, re-testing the *fixed*
// version against a real Preview deployment — the per-object leak survived the first
// fix because that fix only reconstructed the feed wrapper, not the objects inside it).
// One allowlist function, reused for both the feed's per-object entries and the
// single-object lookup, so there is exactly one place that decides what a
// "NeoWsObjectDto" is allowed to contain.
function sanitizeNeoObject(raw: NeoWsObjectDto): NeoWsObjectDto {
  return {
    id: raw.id,
    name: raw.name,
    absolute_magnitude_h: raw.absolute_magnitude_h,
    estimated_diameter: raw.estimated_diameter,
    is_potentially_hazardous_asteroid: raw.is_potentially_hazardous_asteroid,
    is_sentry_object: raw.is_sentry_object,
    close_approach_data: raw.close_approach_data,
  };
}

export async function fetchNeoFeed(env: Env, start: string, end: string): Promise<NeoWsFeedDto> {
  const url = new URL('https://api.nasa.gov/neo/rest/v1/feed');
  url.searchParams.set('api_key', env.NASA_API_KEY);
  url.searchParams.set('start_date', start);
  url.searchParams.set('end_date', end);

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error('NASA NeoWs feed request failed'), { status: response.status });
  }
  const raw = (await response.json()) as NeoWsFeedDto;
  const near_earth_objects: Record<string, NeoWsObjectDto[]> = {};
  for (const [date, objects] of Object.entries(raw.near_earth_objects)) {
    near_earth_objects[date] = objects.map(sanitizeNeoObject);
  }
  return { near_earth_objects, element_count: raw.element_count };
}

export async function fetchNeoById(env: Env, id: string): Promise<NeoWsObjectDto> {
  const url = new URL(`https://api.nasa.gov/neo/rest/v1/neo/${encodeURIComponent(id)}`);
  url.searchParams.set('api_key', env.NASA_API_KEY);

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error('NASA NeoWs lookup request failed'), { status: response.status });
  }
  return sanitizeNeoObject((await response.json()) as NeoWsObjectDto);
}
