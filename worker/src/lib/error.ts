export interface OrbitApiError {
  type: string;
  title: string;
  status: number;
  code: string;
  message: string;
  traceId: string;
}

export function errorResponse(
  status: number,
  code: string,
  title: string,
  message: string,
  traceId: string,
): Response {
  const body: OrbitApiError = {
    type: `https://orbit.app/errors/${code.toLowerCase().replace(/_/g, '-')}`,
    title,
    status,
    code,
    message,
    traceId,
  };
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  });
}
