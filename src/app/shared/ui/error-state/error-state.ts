import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'orbit-error-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="orbit-error-state" [class.orbit-error-state--compact]="compact()" role="alert">
      @if (!compact()) {
        <svg
          class="orbit-error-state__icon"
          aria-hidden="true"
          width="48"
          height="48"
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="1.5" />
          <line x1="24" y1="14" x2="24" y2="26" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          <circle cx="24" cy="32" r="1.25" fill="currentColor" />
        </svg>
      }
      <p class="orbit-error-state__title">{{ title() }}</p>
      @if (message() && !compact()) {
        <p class="orbit-error-state__message">{{ message() }}</p>
      }
      @if (retryable()) {
        <button class="orbit-error-state__retry" type="button" (click)="retry.emit()">
          {{ retryLabel() }}
        </button>
      }
    </div>
  `,
  styles: [
    `
      .orbit-error-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--space-3);
        padding: var(--space-9) var(--space-5);
        text-align: center;

        &--compact {
          flex-direction: row;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-3) var(--space-4);
          text-align: left;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          gap: var(--space-3);

          .orbit-error-state__title {
            font-size: var(--font-size-sm);
            font-weight: var(--font-weight-regular, normal);
          }

          .orbit-error-state__retry {
            margin-top: 0;
            flex-shrink: 0;
          }
        }
      }

      .orbit-error-state__icon {
        color: var(--color-error);
        opacity: 0.8;
      }

      .orbit-error-state__title {
        margin: 0;
        font-size: var(--font-size-base);
        font-weight: var(--font-weight-medium);
        color: var(--color-text-primary);
      }

      .orbit-error-state__message {
        margin: 0;
        font-size: var(--font-size-sm);
        color: var(--color-text-tertiary);
        max-width: 40ch;
        line-height: var(--line-height-relaxed);
      }

      .orbit-error-state__retry {
        margin-top: var(--space-2);
        padding: var(--space-2) var(--space-5);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: transparent;
        color: var(--color-text-secondary);
        font-size: var(--font-size-sm);
        font-family: var(--font-family-sans);
        cursor: pointer;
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
    `,
  ],
})
export class ErrorState {
  readonly title = input<string>('Algo correu mal');
  readonly message = input<string | undefined>(undefined);
  readonly retryable = input(true);
  readonly retryLabel = input('Tentar novamente');
  readonly compact = input(false);
  readonly retry = output<void>();
}
