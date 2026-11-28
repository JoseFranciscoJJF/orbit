import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  imports: [RouterLink, RouterLinkActive, TranslocoPipe],
  selector: 'orbit-navigation',
  styleUrl: './navigation.scss',
  template: `
    <nav class="orbit-navigation" aria-label="Primary">
      <a routerLink="/astronomy" routerLinkActive="is-active">{{ 'nav.astronomy' | transloco }}</a>
      <a routerLink="/near-earth-objects" routerLinkActive="is-active">{{ 'nav.neo' | transloco }}</a>
      <a routerLink="/search" routerLinkActive="is-active">{{ 'nav.search' | transloco }}</a>
      <a routerLink="/about" routerLinkActive="is-active">{{ 'nav.about' | transloco }}</a>
    </nav>
  `,
})
export class Navigation {}
