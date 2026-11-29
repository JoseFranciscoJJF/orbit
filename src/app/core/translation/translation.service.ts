import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { AppConfig } from '../config/app-config';

export class TranslationUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TranslationUnavailableError';
  }
}

interface TranslateResponseDto {
  translatedText: string;
}

// User-initiated only (never automatic) — proxies to the Worker's /translate route
// (Azure Translator, free tier), which itself never runs unless a key is configured.
// Never presented as official NASA text — always paired with a disclosure in the UI
// (shared/ui/translatable-text/), consistent with "never fabricate" (orbit-context.md §9).
@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfig);

  async translate(text: string, targetLang: 'pt' | 'es'): Promise<string> {
    try {
      const dto = await firstValueFrom(
        this.http.post<TranslateResponseDto>(`${this.config.orbitApiBaseUrl}/translate`, { text, targetLang })
          .pipe(timeout(10_000)),
      );
      return dto.translatedText;
    } catch (err) {
      if (err instanceof HttpErrorResponse) {
        throw new TranslationUnavailableError(err.error?.message ?? 'Translation unavailable');
      }
      throw new TranslationUnavailableError('Translation unavailable');
    }
  }
}
