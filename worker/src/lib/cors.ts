const LOCALHOST_PATTERN = /^http:\/\/localhost(:\d+)?$/;

export function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && LOCALHOST_PATTERN.test(origin) ? origin : 'http://localhost:4200';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}
