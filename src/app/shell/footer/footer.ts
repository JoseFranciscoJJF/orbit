import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'orbit-footer',
  styleUrl: './footer.scss',
  templateUrl: './footer.html',
})
export class Footer {
  protected readonly currentYear = new Date().getFullYear();
}
