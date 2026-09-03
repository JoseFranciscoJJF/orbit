import { Provider } from '@angular/core';
import { provideTransloco, TranslocoLoader, Translation } from '@jsverse/transloco';

/** Loader síncrono sem HTTP, para testes unitários de componentes que usam TranslocoPipe. */
class TranslocoTestingLoader implements TranslocoLoader {
  getTranslation(): Promise<Translation> {
    return Promise.resolve({});
  }
}

export function provideTranslocoTesting(): Provider[] {
  return [
    provideTransloco({
      config: { availableLangs: ['pt', 'en'], defaultLang: 'pt' },
      loader: TranslocoTestingLoader,
    }),
  ];
}
