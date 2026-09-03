import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Navigation } from '../navigation/navigation';

@Component({
  imports: [RouterLink, Navigation],
  selector: 'orbit-header',
  styleUrl: './header.scss',
  templateUrl: './header.html',
})
export class Header {}
