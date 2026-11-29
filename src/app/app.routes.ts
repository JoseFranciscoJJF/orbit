import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'astronomy',
    pathMatch: 'full',
  },
  {
    path: 'astronomy',
    loadComponent: () =>
      import('./features/astronomy/pages/astronomy-page/astronomy-page').then(
        (m) => m.AstronomyPage,
      ),
  },
  {
    path: 'astronomy/:date',
    loadComponent: () =>
      import('./features/astronomy/pages/astronomy-page/astronomy-page').then(
        (m) => m.AstronomyPage,
      ),
  },
  {
    path: 'near-earth-objects',
    loadComponent: () =>
      import(
        './features/near-earth-objects/pages/near-earth-objects-page/near-earth-objects-page'
      ).then((m) => m.NearEarthObjectsPage),
  },
  {
    path: 'search',
    loadComponent: () =>
      import('./features/search/pages/search-page/search-page').then((m) => m.SearchPage),
  },
  {
    path: 'about',
    loadComponent: () =>
      import('./features/about/about-page/about-page').then((m) => m.AboutPage),
  },
  {
    path: 'explore',
    loadComponent: () =>
      import('./features/explore/pages/explore-page/explore-page').then((m) => m.ExplorePage),
  },
  {
    path: '**',
    redirectTo: 'astronomy',
  },
];
