import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Navigation } from '../navigation/navigation';
import { LanguageSwitcher } from './language-switcher/language-switcher';

@Component({
  imports: [RouterLink, Navigation, LanguageSwitcher],
  selector: 'orbit-header',
  styleUrl: './header.scss',
  templateUrl: './header.html',
})
export class Header {}
