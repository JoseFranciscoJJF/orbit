import { Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * `level` é o nível semântico real (estrutura do documento, acessibilidade).
 * `size` é o tamanho visual — podem divergir de propósito: uma secção pode
 * precisar de um <h2> semântico com aparência de <h4>, sem quebrar a
 * hierarquia real do documento.
 */
@Component({
  selector: 'orbit-heading',
  imports: [NgTemplateOutlet],
  templateUrl: './heading.html',
  styleUrl: './heading.scss',
})
export class Heading {
  readonly level = input<HeadingLevel>(2);
  readonly size = input<HeadingLevel | undefined>(undefined);

  protected get visualSize(): HeadingLevel {
    return this.size() ?? this.level();
  }
}
