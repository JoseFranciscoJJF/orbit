import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from '../header/header';
import { Footer } from '../footer/footer';

/**
 * App Shell — estrutura global (header/nav/footer). Sem lógica de nenhuma
 * feature específica (plan.md §11).
 */
@Component({
  imports: [RouterOutlet, Header, Footer],
  selector: 'orbit-layout',
  styleUrl: './layout.scss',
  templateUrl: './layout.html',
})
export class Layout {}
