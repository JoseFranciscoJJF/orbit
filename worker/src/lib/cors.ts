const DEV_ORIGINS = ['http://localhost:4200', 'http://localhost:4000'];

export function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && DEV_ORIGINS.includes(origin) ? origin : DEV_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}
