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
  return response.json() as Promise<NeoWsFeedDto>;
}

export async function fetchNeoById(env: Env, id: string): Promise<NeoWsObjectDto> {
  const url = new URL(`https://api.nasa.gov/neo/rest/v1/neo/${encodeURIComponent(id)}`);
  url.searchParams.set('api_key', env.NASA_API_KEY);

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error('NASA NeoWs lookup request failed'), { status: response.status });
  }
  return response.json() as Promise<NeoWsObjectDto>;
}
