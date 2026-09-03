import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export type LinkVariant = 'default' | 'muted';

/**
 * Link genérico do Design System. Para navegação interna usa `routerLink`;
 * para externa, `href` + `target="_blank"` já aplica `rel="noopener noreferrer"`.
 */
@Component({
  selector: 'orbit-link',
  imports: [RouterLink],
  templateUrl: './link.html',
  styleUrl: './link.scss',
})
export class Link {
  readonly routerLink = input<string | undefined>(undefined);
  readonly href = input<string | undefined>(undefined);
  readonly external = input(false);
  readonly variant = input<LinkVariant>('default');
}
