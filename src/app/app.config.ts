import {
  APP_INITIALIZER,
  ApplicationConfig,
  ErrorHandler,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
  isDevMode,
} from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideRouter } from '@angular/router';

registerLocaleData(localePt);
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { GlobalErrorHandler } from './core/error-handling/global-error-handler';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { TranslocoHttpLoader } from './transloco-loader';
import { provideTransloco } from '@jsverse/transloco';
import { environment } from '../environments/environment';
import { LanguageService } from './core/i18n/language.service';
import { ASTRONOMY_REPOSITORY } from './features/astronomy/domain/astronomy.repository';
import { NasaAstronomyRepository } from './features/astronomy/infrastructure/nasa-astronomy.repository';
import { NEO_REPOSITORY } from './features/near-earth-objects/domain/neo.repository';
import { NasaNeoRepository } from './features/near-earth-objects/infrastructure/nasa-neo.repository';
import { GALLERY_REPOSITORY } from './features/explore/domain/gallery.repository';
import { NasaImageLibraryRepository } from './features/explore/infrastructure/nasa-image-library.repository';
import { ANALYTICS_PORT } from './core/analytics/analytics.port';
import { DefaultAnalyticsAdapter } from './core/analytics/default-analytics.adapter';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideClientHydration(),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideHttpClient(withFetch()),
    { provide: LOCALE_ID, useValue: 'pt' },
    {
      provide: APP_INITIALIZER,
      useFactory: (lang: LanguageService) => () => lang.init(),
      deps: [LanguageService],
      multi: true,
    },
    { provide: ASTRONOMY_REPOSITORY, useClass: NasaAstronomyRepository },
    { provide: NEO_REPOSITORY, useClass: NasaNeoRepository },
    { provide: GALLERY_REPOSITORY, useClass: NasaImageLibraryRepository },
    { provide: ANALYTICS_PORT, useClass: DefaultAnalyticsAdapter },
    provideTransloco({
      config: {
        availableLangs: [...environment.supportedLocales],
        defaultLang: environment.defaultLocale,
        // BR-052: troca de idioma em runtime, sem rebuild.
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: TranslocoHttpLoader,
    }),
  ],
};
