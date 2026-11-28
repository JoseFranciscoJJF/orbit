import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'orbit-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
  host: {
    '[class.orbit-container--wide]': `size() === 'wide'`,
  },
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        max-width: 960px;
        margin-inline: auto;
        padding-inline: var(--space-5);
      }

      :host(.orbit-container--wide) {
        max-width: 1280px;
      }

      @media (max-width: 639px) {
        :host {
          padding-inline: var(--space-4);
        }
      }
    `,
  ],
})
export class Container {
  readonly size = input<'default' | 'wide'>('default');
}
