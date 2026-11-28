import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'search',
    renderMode: RenderMode.Server,
  },
  {
    path: 'about',
    renderMode: RenderMode.Prerender,
  },
  {
    // Dynamic: today's APOD changes daily — no prerender
    path: 'astronomy',
    renderMode: RenderMode.Server,
  },
  {
    // Dynamic: parameterised by date — can't enumerate all valid dates
    path: 'astronomy/:date',
    renderMode: RenderMode.Server,
  },
  {
    // Dynamic: depends on current date + query params
    path: 'near-earth-objects',
    renderMode: RenderMode.Server,
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
