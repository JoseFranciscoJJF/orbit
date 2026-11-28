import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'orbit-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
  host: {
    '[style.width]': 'width()',
    '[style.height]': 'height()',
    '[style.border-radius]': 'radius()',
    'aria-hidden': 'true',
    'aria-busy': 'true',
  },
  styles: [
    `
      :host {
        display: block;
        background: linear-gradient(
          90deg,
          var(--color-surface-1) 25%,
          var(--color-surface-2) 50%,
          var(--color-surface-1) 75%
        );
        background-size: 200% 100%;
        border-radius: var(--radius-sm);
        animation: orbit-shimmer 1.6s ease-in-out infinite;
      }

      @keyframes orbit-shimmer {
        0% {
          background-position: 200% 0;
        }
        100% {
          background-position: -200% 0;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        :host {
          animation: none;
          background: var(--color-surface-2);
        }
      }
    `,
  ],
})
export class Skeleton {
  readonly width = input<string>('100%');
  readonly height = input<string>('1rem');
  readonly radius = input<string>('var(--radius-sm)');
}
