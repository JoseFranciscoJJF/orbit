import { Env } from '../env';
import { translateText } from '../nasa/mymemory-translator.client';
import { errorResponse } from '../lib/error';
import { logProviderError } from '../lib/logger';

// Target languages this app's own UI supports beyond English — the source language,
// which is what NASA's own text always arrives in and is never itself a translation target.
const SUPPORTED_TARGETS = new Set(['pt', 'es']);
// MyMemory's free daily quota is small (5,000-50,000 chars/day, research.md/plan.md §45) —
// a tighter cap than Azure's own 4000-char limit protects that quota from a single
// oversized request, not just from abuse. Real APOD explanations rarely exceed ~1500 chars.
const MAX_TEXT_LENGTH = 2000;

export async function handleTranslate(
  env: Env,
  request: Request,
  traceId: string,
): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse(400, 'INVALID_BODY', 'Invalid body', 'Request body must be JSON', traceId);
  }

  const { text, targetLang } = (payload ?? {}) as { text?: unknown; targetLang?: unknown };
  if (typeof text !== 'string' || !text.trim()) {
    return errorResponse(400, 'MISSING_TEXT', 'Missing text', 'A non-empty "text" field is required', traceId);
  }
  if (typeof targetLang !== 'string' || !SUPPORTED_TARGETS.has(targetLang)) {
    return errorResponse(400, 'INVALID_TARGET_LANG', 'Invalid target language', `Unsupported targetLang: ${String(targetLang)}`, traceId);
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return errorResponse(400, 'TEXT_TOO_LONG', 'Text too long', `Text exceeds ${MAX_TEXT_LENGTH} characters`, traceId);
  }

  try {
    const translatedText = await translateText(env, text, targetLang);
    return new Response(JSON.stringify({ translatedText }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    logProviderError('mymemory-translator', traceId, err);
    const status = (err as { status?: number }).status;
    if (status === 429) {
      return errorResponse(429, 'PROVIDER_RATE_LIMITED', 'Rate limited', 'Translation provider daily quota exceeded', traceId);
    }
    return errorResponse(503, 'PROVIDER_UNAVAILABLE', 'Provider unavailable', 'Translation is currently unavailable', traceId);
  }
}
