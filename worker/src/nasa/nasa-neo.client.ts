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
  // NeoWs echoes the request URL — including our own api_key query param — back in
  // `links.next`/`links.previous` on every feed response. `NeoWsFeedDto` never declared
  // that field and nothing in this app reads it, but the route handler used to
  // JSON.stringify() the raw object straight through, leaking the real key to any
  // client (found live on the first real Vercel deployment, 2026-12-03). Returning an
  // explicit allowlist of fields — not a type cast — is what actually prevents this,
  // since a TS interface doesn't strip extra runtime properties by itself.
  return { near_earth_objects: raw.near_earth_objects, element_count: raw.element_count };
}

export async function fetchNeoById(env: Env, id: string): Promise<NeoWsObjectDto> {
  const url = new URL(`https://api.nasa.gov/neo/rest/v1/neo/${encodeURIComponent(id)}`);
  url.searchParams.set('api_key', env.NASA_API_KEY);

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error('NASA NeoWs lookup request failed'), { status: response.status });
  }
  const raw = (await response.json()) as NeoWsObjectDto;
  // Same allowlist precaution as fetchNeoFeed() above — this endpoint doesn't return a
  // `links` field with the key today, but NeoWs's own `orbital_data` block (not declared
  // in NeoWsObjectDto, never used by this app either) is exactly the kind of extra,
  // unvetted field that a straight passthrough would leak if NASA ever changes it.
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
