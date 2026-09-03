import { Component, input } from '@angular/core';
import type { ButtonVariant, ButtonSize } from '../button/button';

/**
 * Botão só com ícone. `ariaLabel` é obrigatório — sem texto visível, a
 * acessibilidade depende inteiramente dele (BR-110).
 */
@Component({
  selector: 'orbit-icon-button',
  imports: [],
  templateUrl: './icon-button.html',
  styleUrl: './icon-button.scss',
})
export class IconButton {
  readonly ariaLabel = input.required<string>();
  readonly variant = input<ButtonVariant>('ghost');
  readonly size = input<ButtonSize>('md');
  readonly disabled = input(false);
}
