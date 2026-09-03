import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * Wraps the raw build-time environment so the rest of the app depends on this
 * abstraction, not on `environment.ts` directly (testability, single source of truth).
 */
@Injectable({ providedIn: 'root' })
export class AppConfig {
  readonly production = environment.production;
  readonly orbitApiBaseUrl = environment.orbitApiBaseUrl;
  readonly defaultLocale = environment.defaultLocale;
  readonly supportedLocales = environment.supportedLocales;
}
