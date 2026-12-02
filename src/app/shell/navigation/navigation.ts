import { ChangeDetectionStrategy, Component, HostListener, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

interface NavItem {
  readonly path: string;
  readonly labelKey: string;
  readonly icon: string;
}

// Minimal single-stroke icons, 20x20 viewBox, intentionally plain (astronomy/orbit/compass
// motifs) — not decorative clutter, just enough visual weight to stop the dropdown reading
// as a bare unstyled list (found "feels amateur" live, 2026-11-29).
const ICON_STAR = 'M10 2l1.8 5.6H18l-4.6 3.4 1.8 5.6-5.2-3.6-5.2 3.6 1.8-5.6L2 7.6h6.2z';
const ICON_COMPASS = 'M10 18a8 8 0 100-16 8 8 0 000 16zM13 7l-2 6-4-2 2-6 4 2z';
const ICON_ORBIT = 'M10 3a7 7 0 100 14 7 7 0 000-14z M17 6a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z';
const ICON_SEARCH = 'M9 16a7 7 0 100-14 7 7 0 000 14zM18 18l-4.3-4.3';
const ICON_INFO = 'M10 18a8 8 0 100-16 8 8 0 000 16zM10 9v5M10 6.5v.01';

const NAV_ITEMS: readonly NavItem[] = [
  { path: '/astronomy', labelKey: 'nav.astronomy', icon: ICON_STAR },
  { path: '/explore', labelKey: 'nav.explore', icon: ICON_COMPASS },
  { path: '/near-earth-objects', labelKey: 'nav.neo', icon: ICON_ORBIT },
  { path: '/search', labelKey: 'nav.search', icon: ICON_SEARCH },
  { path: '/about', labelKey: 'nav.about', icon: ICON_INFO },
];

@Component({
  imports: [RouterLink, RouterLinkActive, TranslocoPipe],
  selector: 'orbit-navigation',
  styleUrl: './navigation.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      class="orbit-navigation__toggle"
      type="button"
      [attr.aria-expanded]="open()"
      aria-controls="orbit-navigation-list"
      [attr.aria-label]="(open() ? 'nav.toggle.close' : 'nav.toggle.open') | transloco"
      (click)="open.set(!open())"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        @if (!open()) {
          <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        } @else {
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        }
      </svg>
    </button>

    <!-- Decorative backdrop, click-to-dismiss only — Escape (onEscape) is the keyboard
         equivalent, not a key handler on this scrim itself. -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="orbit-navigation__backdrop" [class.is-open]="open()" (click)="open.set(false)"></div>

    <nav
      id="orbit-navigation-list"
      class="orbit-navigation"
      [class.is-open]="open()"
      aria-label="Primary"
    >
      @for (item of items; track item.path) {
        <a [routerLink]="item.path" routerLinkActive="is-active" (click)="open.set(false)">
          <svg class="orbit-navigation__icon" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none">
            <path [attr.d]="item.icon" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>{{ item.labelKey | transloco }}</span>
        </a>
      }
    </nav>
  `,
})
export class Navigation {
  protected readonly open = signal(false);
  protected readonly items = NAV_ITEMS;

  // Bound to `document`, not the `<nav>` itself — the toggle button that opens the menu
  // is a sibling of `<nav>`, not a descendant, so focus sitting on the button after a
  // click would never let an escape binding on `<nav>` see the keydown (found live, 2026-11-29).
  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) {
      this.open.set(false);
    }
  }
}
