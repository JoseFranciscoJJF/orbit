import { Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export type TextSize = 'xs' | 'sm' | 'base' | 'lg';
export type TextTone = 'primary' | 'secondary' | 'tertiary';
export type TextElement = 'p' | 'span';

@Component({
  selector: 'orbit-text',
  imports: [NgTemplateOutlet],
  templateUrl: './text.html',
  styleUrl: './text.scss',
})
export class Text {
  /** Nomeado `tag`, não `as` — `as` é palavra reservada na sintaxe de template do Angular. */
  readonly tag = input<TextElement>('p');
  readonly size = input<TextSize>('base');
  readonly tone = input<TextTone>('primary');
}
