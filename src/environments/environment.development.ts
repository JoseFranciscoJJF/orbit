export const environment = {
  production: false,
  orbitApiBaseUrl: 'http://localhost:8787', // Wrangler dev server — cd worker && npm run dev
  defaultLocale: 'pt',
  supportedLocales: ['pt', 'en', 'es'] as const,
};

