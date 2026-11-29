import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { TranslocoPipe } from '@jsverse/transloco';
import { AstronomicalObservation } from '../../domain/astronomical-observation';
import { MediaViewer } from '../../../../shared/ui/media-viewer/media-viewer';
import { TranslatableText } from '../../../../shared/ui/translatable-text/translatable-text';

@Component({
  selector: 'orbit-observation-detail',
  standalone: true,
  imports: [MediaViewer, DatePipe, TranslocoPipe, TranslatableText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="orbit-obs">
      <header class="orbit-obs__header">
        <time class="orbit-obs__date orbit-numeric" [dateTime]="obs().date.value">
          {{ obs().date.value | date: 'd MMMM yyyy' }}
        </time>
        <h1 class="orbit-obs__title">{{ obs().title }}</h1>
      </header>

      <button
        class="orbit-obs__media-trigger"
        type="button"
        (click)="imageClicked.emit()"
        [attr.aria-label]="'astronomy.image.open-detail' | transloco"
      >
        <orbit-media-viewer
          class="orbit-obs__media"
          [type]="obs().media.type"
          [url]="obs().media.url"
          [hdUrl]="obs().media.hdUrl"
          [alt]="obs().title"
        />
      </button>

      <orbit-translatable-text class="orbit-obs__explanation" [text]="obs().explanation" />

      @if (obs().source.copyright) {
        <footer class="orbit-obs__provenance">
          <span class="orbit-obs__provenance-label">© </span>{{ obs().source.copyright }}
        </footer>
      }
    </article>
  `,
  styles: [
    `
      @use 'tokens';

      .orbit-obs {
        display: flex;
        flex-direction: column;
        gap: var(--space-5);
      }

      .orbit-obs__header {
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
      }

      .orbit-obs__date {
        font-size: var(--font-size-sm);
        color: var(--color-text-tertiary);
        letter-spacing: 0.04em;
      }

      .orbit-obs__title {
        font-size: var(--font-size-2xl);
        font-family: var(--font-family-serif);
        font-weight: var(--font-weight-semibold);
        color: var(--color-text-primary);
        line-height: var(--line-height-tight);
        margin: 0;

        @media (max-width: (tokens.$breakpoint-sm - 1)) {
          font-size: var(--font-size-xl);
        }
      }

      .orbit-obs__media-trigger {
        display: block;
        width: 100%;
        padding: 0;
        border: none;
        border-radius: var(--radius-md);
        background: transparent;
        cursor: pointer;

        &:focus-visible {
          outline: 2px solid var(--color-focus-ring);
          outline-offset: 2px;
        }
      }

      .orbit-obs__media {
        display: block;
      }

      .orbit-obs__explanation {
        font-size: var(--font-size-base);
        color: var(--color-text-secondary);
        line-height: var(--line-height-relaxed);
        margin: 0;
        max-width: 72ch;
      }

      .orbit-obs__provenance {
        font-size: var(--font-size-xs);
        color: var(--color-text-tertiary);
        letter-spacing: 0.02em;
      }
    `,
  ],
})
export class ObservationDetail {
  readonly obs = input.required<AstronomicalObservation>();
  readonly imageClicked = output<void>();
}
