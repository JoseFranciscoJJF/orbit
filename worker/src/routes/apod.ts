import { Env } from '../env';
import { fetchApod } from '../nasa/nasa-apod.client';
import { errorResponse } from '../lib/error';
import { logProviderError } from '../lib/logger';

export async function handleApod(
  env: Env,
  url: URL,
  traceId: string,
): Promise<Response> {
  const date = url.searchParams.get('date') ?? undefined;

  if (date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return errorResponse(400, 'INVALID_DATE', 'Invalid date format', 'Date must be YYYY-MM-DD', traceId);
  }

  try {
    const apod = await fetchApod(env, date);
    // Historical APOD is immutable; today's refreshes hourly
    const maxAge = date ? 86400 : 3600;
    return new Response(JSON.stringify(apod), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${maxAge}, s-maxage=${maxAge}`,
      },
    });
  } catch (err: unknown) {
    logProviderError('nasa-apod', traceId, err);
    const status = (err as { status?: number }).status;
    if (status === 429) return errorResponse(429, 'PROVIDER_RATE_LIMITED', 'Rate limited', 'NASA API rate limit exceeded', traceId);
    if (status === 404) return errorResponse(404, 'PROVIDER_NOT_FOUND', 'Not found', 'No observation found for this date', traceId);
    return errorResponse(503, 'PROVIDER_UNAVAILABLE', 'Provider unavailable', 'NASA APOD is currently unavailable', traceId);
  }
}
