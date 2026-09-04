import { Env } from '../env';

export interface ApodDto {
  date: string;
  title: string;
  explanation: string;
  url: string;
  hdurl?: string;
  media_type: 'image' | 'video';
  copyright?: string;
  service_version: string;
}

export async function fetchApod(env: Env, date?: string): Promise<ApodDto> {
  const url = new URL('https://api.nasa.gov/planetary/apod');
  url.searchParams.set('api_key', env.NASA_API_KEY);
  if (date) url.searchParams.set('date', date);

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error('NASA APOD request failed'), { status: response.status });
  }
  return response.json() as Promise<ApodDto>;
}
