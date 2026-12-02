// ARCH-054/§33 (orbit-plan.md), BR-065/BR-066 (orbit-business.md): technical telemetry is
// a distinct concern from analytics, and must never log credentials. Every nasa-*.client.ts
// throw already carries only a safe literal message + upstream status (no URL, no api_key —
// confirmed by reading those call sites before writing this), so logging `message`/`status`
// here is safe by construction, not by filtering.
//
// Structured JSON lines (not free text) so this reads cleanly in `wrangler tail` today and
// in a real log sink without any reshaping once Fase 8 wires one up.

export interface RequestLogEntry {
  traceId: string;
  method: string;
  pathname: string;
  status: number;
  durationMs: number;
}

export function logRequest(entry: RequestLogEntry): void {
  const level = entry.status >= 500 ? 'error' : entry.status >= 400 ? 'warn' : 'info';
  console.log(JSON.stringify({ level, type: 'request', ...entry }));
}

export function logProviderError(provider: string, traceId: string, err: unknown): void {
  const status = (err as { status?: number } | undefined)?.status;
  const message = err instanceof Error ? err.message : 'Unknown error';
  console.error(JSON.stringify({ level: 'error', type: 'provider-error', traceId, provider, status, message }));
}
