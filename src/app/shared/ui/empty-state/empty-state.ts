import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'orbit-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="orbit-empty-state" role="status">
      <svg
        class="orbit-empty-state__icon"
        aria-hidden="true"
        width="48"
        height="48"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="1.5" />
        <circle cx="24" cy="24" r="6" stroke="currentColor" stroke-width="1.5" />
        <line x1="4" y1="24" x2="18" y2="24" stroke="currentColor" stroke-width="1.5" />
        <line x1="30" y1="24" x2="44" y2="24" stroke="currentColor" stroke-width="1.5" />
      </svg>
      <p class="orbit-empty-state__title">{{ title() }}</p>
      @if (body()) {
        <p class="orbit-empty-state__body">{{ body() }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: [
    `
      .orbit-empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--space-3);
        padding: var(--space-9) var(--space-5);
        text-align: center;
      }

      .orbit-empty-state__icon {
        color: var(--color-text-tertiary);
        opacity: 0.6;
      }

      .orbit-empty-state__title {
        margin: 0;
        font-size: var(--font-size-base);
        font-weight: var(--font-weight-medium);
        color: var(--color-text-secondary);
      }

      .orbit-empty-state__body {
        margin: 0;
        font-size: var(--font-size-sm);
        color: var(--color-text-tertiary);
        max-width: 36ch;
        line-height: var(--line-height-relaxed);
      }
    `,
  ],
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly body = input<string | undefined>(undefined);
}
