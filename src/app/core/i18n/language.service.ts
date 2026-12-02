import { DOCUMENT } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { TranslocoService } from '@jsverse/transloco';
import { ANALYTICS_PORT } from '../analytics/analytics.port';

export type Lang = 'pt' | 'en' | 'es';

const VALID_LANGS = new Set<string>(['pt', 'en', 'es']);
const STORAGE_KEY = 'orbit-lang';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly transloco = inject(TranslocoService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly analytics = inject(ANALYTICS_PORT);

  readonly activeLang = signal<Lang>('pt');

  init(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && VALID_LANGS.has(stored)) {
      // A restored preference on boot is not a user action in this session — tracking it
      // would count every return visit as a "language change" that never actually happened.
      this.activeLang.set(stored as Lang);
      this.transloco.setActiveLang(stored as Lang);
      this.document.documentElement.lang = stored as Lang;
    }
  }

  setLang(lang: Lang): void {
    const from = this.activeLang();
    this.activeLang.set(lang);
    this.transloco.setActiveLang(lang);
    this.document.documentElement.lang = lang;
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(STORAGE_KEY, lang);
    }
    if (from !== lang) {
      this.analytics.track({ name: 'language_changed', from, to: lang });
    }
  }
}
