import { Component } from '@angular/core';
import { Layout } from './shell/layout/layout';

@Component({
  imports: [Layout],
  selector: 'orbit-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
