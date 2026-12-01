import { Env } from '../env';

const TRANSLATE_BASE = 'https://api.mymemory.translated.net/get';
// MyMemory's own documented per-request cap is ~500 bytes on `q` — stay safely under it;
// NASA's English source text is almost entirely ASCII, so chars ≈ bytes here.
const MAX_CHUNK_LENGTH = 450;

// MyMemory Translated API (Translated srl) — genuinely free, no API key, no credit card.
// Replaces Azure Translator (2026-11-29 choice): Azure's free tier turned out to require
// a card on file despite being advertised as free, confirmed live by the user, 2026-11-30.
// Lower daily quota (5,000 chars/day anonymous, 50,000/day with an email via `de=` —
// still free, still no card) is an acceptable trade-off for an opt-in, low-traffic feature.
function splitIntoChunks(text: string): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) ?? [text];
  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (current && current.length + sentence.length > MAX_CHUNK_LENGTH) {
      chunks.push(current.trim());
      current = '';
    }
    current += sentence;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text];
}

interface MyMemoryResponse {
  responseData?: { translatedText?: string };
  responseStatus?: number | string;
}

async function translateChunk(env: Env, text: string, targetLang: string): Promise<string> {
  const url = new URL(TRANSLATE_BASE);
  url.searchParams.set('q', text);
  url.searchParams.set('langpair', `en|${targetLang}`);
  if (env.TRANSLATOR_EMAIL) {
    url.searchParams.set('de', env.TRANSLATOR_EMAIL);
  }

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw Object.assign(new Error('MyMemory request failed'), { status: response.status });
  }

  const body = (await response.json()) as MyMemoryResponse;
  const translated = body.responseData?.translatedText;
  const status = Number(body.responseStatus);
  // MyMemory returns HTTP 200 even when the daily quota is exhausted — the real error
  // lives inside the JSON body (responseStatus != 200, or a "MYMEMORY WARNING" string
  // smuggled into the translation field itself), not the HTTP status code.
  if (!translated || status !== 200 || translated.startsWith('MYMEMORY WARNING')) {
    throw Object.assign(new Error('MyMemory quota exceeded or translation failed'), { status: 429 });
  }
  return translated;
}

export async function translateText(env: Env, text: string, targetLang: string): Promise<string> {
  const chunks = splitIntoChunks(text);
  const translated: string[] = [];
  for (const chunk of chunks) {
    translated.push(await translateChunk(env, chunk, targetLang));
  }
  return translated.join(' ');
}
