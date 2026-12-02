import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService, Lang } from '../../../core/i18n/language.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'orbit-language-switcher',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="orbit-lang-switcher">
      <button
        class="orbit-lang-switcher__trigger"
        type="button"
        [attr.aria-expanded]="open()"
        aria-controls="orbit-lang-switcher-list"
        [attr.aria-label]="('lang-switcher.aria' | transloco) + ': ' + langService.activeLang().toUpperCase()"
        (click)="open.set(!open())"
      >
        {{ langService.activeLang().toUpperCase() }}
        <svg class="orbit-lang-switcher__chevron" viewBox="0 0 12 8" width="10" height="7" aria-hidden="true">
          <path d="M1 1l5 5 5-5" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      <!-- Decorative backdrop, click-to-dismiss only — Escape (onEscape) is the keyboard
           equivalent, not a key handler on this scrim itself. -->
      <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
      <div class="orbit-lang-switcher__backdrop" [class.is-open]="open()" (click)="open.set(false)"></div>

      <div
        id="orbit-lang-switcher-list"
        class="orbit-lang-switcher__list"
        [class.is-open]="open()"
        role="listbox"
        [attr.aria-label]="'lang-switcher.aria' | transloco"
      >
        @for (lang of langs; track lang) {
          <button
            type="button"
            class="orbit-lang-switcher__option"
            role="option"
            [class.is-active]="langService.activeLang() === lang"
            [attr.aria-selected]="langService.activeLang() === lang"
            (click)="select(lang)"
          >
            {{ ('lang-switcher.' + lang + '.aria') | transloco }}
          </button>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        flex-shrink: 0;
      }

      .orbit-lang-switcher {
        position: relative;
      }

      .orbit-lang-switcher__trigger {
        display: flex;
        align-items: center;
        gap: var(--space-1);
        font-family: var(--font-family-sans);
        font-size: var(--font-size-xs);
        font-weight: var(--font-weight-medium);
        letter-spacing: 0.06em;
        color: var(--color-text-secondary);
        background: transparent;
        border: 1px solid var(--color-border);
        padding: var(--space-1) var(--space-3);
        border-radius: var(--radius-sm);
        cursor: pointer;
        line-height: 1;
        transition:
          color var(--duration-fast) var(--easing-standard),
          border-color var(--duration-fast) var(--easing-standard);

        &:hover {
          color: var(--color-text-primary);
          border-color: var(--color-text-tertiary);
        }

        &:focus-visible {
          outline: 2px solid var(--color-focus-ring);
          outline-offset: 2px;
        }
      }

      .orbit-lang-switcher__chevron {
        transition: transform var(--duration-fast) var(--easing-standard);
      }

      .orbit-lang-switcher__trigger[aria-expanded='true'] .orbit-lang-switcher__chevron {
        transform: rotate(180deg);
      }

      .orbit-lang-switcher__backdrop {
        display: none;

        &.is-open {
          display: block;
          position: fixed;
          inset: 0;
          z-index: calc(var(--z-sticky) - 1);
        }
      }

      .orbit-lang-switcher__list {
        list-style: none;
        margin: 0;
        position: absolute;
        top: calc(100% + var(--space-2));
        right: 0;
        min-width: 140px;
        background: color-mix(in srgb, var(--color-bg) 88%, transparent);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        padding: var(--space-2);
        box-shadow:
          0 16px 40px rgba(0, 0, 0, 0.35),
          0 2px 8px rgba(0, 0, 0, 0.25);
        z-index: var(--z-sticky);

        opacity: 0;
        visibility: hidden;
        transform: translateY(-6px) scale(0.98);
        transform-origin: top right;
        pointer-events: none;
        transition:
          opacity var(--duration-base) var(--easing-decelerate),
          transform var(--duration-base) var(--easing-decelerate),
          visibility var(--duration-base) var(--easing-decelerate);

        &.is-open {
          opacity: 1;
          visibility: visible;
          transform: translateY(0) scale(1);
          pointer-events: auto;
        }
      }

      .orbit-lang-switcher__option {
        display: block;
        width: 100%;
        text-align: left;
        font-family: var(--font-family-sans);
        font-size: var(--font-size-sm);
        color: var(--color-text-secondary);
        background: transparent;
        border: none;
        padding: var(--space-2) var(--space-3);
        border-radius: var(--radius-sm);
        cursor: pointer;
        transition:
          color var(--duration-fast) var(--easing-standard),
          background var(--duration-fast) var(--easing-standard);

        &:hover {
          color: var(--color-text-primary);
          background: var(--color-surface-1);
        }

        &.is-active {
          color: var(--color-accent-blue);
          background: color-mix(in srgb, var(--color-accent-blue) 10%, transparent);
        }

        &:focus-visible {
          outline: 2px solid var(--color-focus-ring);
          outline-offset: 2px;
        }
      }
    `,
  ],
})
export class LanguageSwitcher {
  protected readonly langService = inject(LanguageService);
  protected readonly langs = environment.supportedLocales;
  protected readonly open = signal(false);

  protected select(lang: Lang): void {
    this.langService.setLang(lang);
    this.open.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) {
      this.open.set(false);
    }
  }
}
