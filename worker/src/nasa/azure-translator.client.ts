import { Env } from '../env';

const TRANSLATE_BASE = 'https://api.cognitive.microsofttranslator.com/translate';

// Azure Translator Text API, free tier (F0): 2,000,000 characters/month, no expiry
// (confirmed Nov 2026 — largest free allowance among Azure/Google/DeepL; DeepL's free
// API tier was discontinued July 2026). Used only for user-initiated translation of
// NASA's own English explanation/title text — never automatic, never replacing the
// original as if it were official (orbit-context.md §9, never fabricate).
export async function translateText(env: Env, text: string, targetLang: string): Promise<string> {
  if (!env.AZURE_TRANSLATOR_KEY || !env.AZURE_TRANSLATOR_REGION) {
    throw Object.assign(new Error('Translation is not configured'), { status: 501 });
  }

  const url = new URL(TRANSLATE_BASE);
  url.searchParams.set('api-version', '3.0');
  url.searchParams.set('from', 'en');
  url.searchParams.set('to', targetLang);

  const response = await fetch(url.toString(), {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': env.AZURE_TRANSLATOR_KEY,
      'Ocp-Apim-Subscription-Region': env.AZURE_TRANSLATOR_REGION,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([{ text }]),
  });

  if (!response.ok) {
    throw Object.assign(new Error('Azure Translator request failed'), { status: response.status });
  }

  const body = (await response.json()) as { translations: { text: string }[] }[];
  const translated = body[0]?.translations?.[0]?.text;
  if (!translated) {
    throw Object.assign(new Error('No translation returned'), { status: 502 });
  }
  return translated;
}
