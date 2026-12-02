import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { TranslationService } from '../../../core/translation/translation.service';
import { ANALYTICS_PORT } from '../../../core/analytics/analytics.port';

type State = 'original' | 'loading' | 'translated' | 'error';

// Wraps any block of NASA-sourced English text (APOD explanation/title, NASA Image Library
// descriptions) with an opt-in "Translate" affordance — never automatic, never presented
// as official (orbit-context.md §9). Reused by ObservationDetail and DetailDrawer — two
// real consumers at design time, same BR-100 "born in shared/" justification already used
// for FallbackImage/DetailDrawer.
@Component({
  selector: 'orbit-translatable-text',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="orbit-translatable-text__content">{{ displayedText() }}</p>

    @if (showAffordance()) {
      <div class="orbit-translatable-text__footer">
        @switch (state()) {
          @case ('original') {
            <button class="orbit-translatable-text__action" type="button" (click)="onTranslate()">
              {{ 'translatable-text.translate' | transloco }}
            </button>
          }
          @case ('loading') {
            <span class="orbit-translatable-text__status">{{ 'common.loading' | transloco }}</span>
          }
          @case ('translated') {
            <span class="orbit-translatable-text__disclosure">{{ 'translatable-text.disclosure' | transloco }}</span>
            <button class="orbit-translatable-text__action" type="button" (click)="onShowOriginal()">
              {{ 'translatable-text.view-original' | transloco }}
            </button>
          }
          @case ('error') {
            <span class="orbit-translatable-text__status orbit-translatable-text__status--error">
              {{ 'translatable-text.error' | transloco }}
            </span>
          }
        }
      </div>
    }
  `,
  styles: [
    `
      // display:block (not the default inline for custom elements) so callers can size
      // this component via a host class exactly like a <p> — font-size/color/line-height
      // are inherited CSS properties and reach the inner <p> through the shadow boundary
      // regardless; max-width/width do not inherit, so they need this to take effect at all.
      :host {
        display: block;
      }

      .orbit-translatable-text__content {
        margin: 0;
        font: inherit;
        color: inherit;
        max-width: inherit;
      }

      .orbit-translatable-text__footer {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        margin-top: var(--space-2);
        font-size: var(--font-size-xs);
      }

      .orbit-translatable-text__action {
        background: transparent;
        border: none;
        padding: 0;
        color: var(--color-accent-blue);
        font-family: var(--font-family-sans);
        font-size: var(--font-size-xs);
        font-weight: var(--font-weight-medium);
        cursor: pointer;
        text-decoration: underline;

        &:hover {
          color: var(--color-text-primary);
        }

        &:focus-visible {
          outline: 2px solid var(--color-focus-ring);
          outline-offset: 2px;
        }
      }

      .orbit-translatable-text__status {
        color: var(--color-text-tertiary);

        &--error {
          color: var(--color-error);
        }
      }

      .orbit-translatable-text__disclosure {
        color: var(--color-text-tertiary);
        font-style: italic;
      }
    `,
  ],
})
export class TranslatableText {
  readonly text = input.required<string>();

  private readonly languageService = inject(LanguageService);
  private readonly translationService = inject(TranslationService);
  private readonly analytics = inject(ANALYTICS_PORT);

  protected readonly state = signal<State>('original');
  private readonly translatedText = signal<string | undefined>(undefined);

  // Only offer translation when the UI is in a non-English language — the source text
  // is always English (NASA's own), so translating "to English" is never useful.
  protected readonly showAffordance = computed(() => this.languageService.activeLang() !== 'en');

  protected readonly displayedText = computed(() =>
    this.state() === 'translated' ? (this.translatedText() ?? this.text()) : this.text(),
  );

  protected async onTranslate(): Promise<void> {
    const target = this.languageService.activeLang();
    if (target === 'en') return;
    this.analytics.track({ name: 'translation_requested', targetLang: target });
    this.state.set('loading');
    try {
      const translated = await this.translationService.translate(this.text(), target);
      this.translatedText.set(translated);
      this.state.set('translated');
    } catch {
      // Never block the original text from being read — compact, non-alarming error,
      // same "coexist discreetly" pattern already established for FallbackImage/ErrorState.
      this.state.set('error');
    }
  }

  protected onShowOriginal(): void {
    this.state.set('original');
  }
}
