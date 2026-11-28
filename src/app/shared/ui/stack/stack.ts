import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'orbit-stack',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
  host: {
    '[style.--stack-gap]': 'gap()',
    '[style.--stack-direction]': 'direction()',
    '[style.--stack-align]': 'align()',
  },
  styles: [
    `
      :host {
        display: flex;
        flex-direction: var(--stack-direction, column);
        gap: var(--stack-gap, var(--space-4));
        align-items: var(--stack-align, stretch);
      }
    `,
  ],
})
export class Stack {
  readonly gap = input<string>('var(--space-4)');
  readonly direction = input<'column' | 'row'>('column');
  readonly align = input<string>('stretch');
}
