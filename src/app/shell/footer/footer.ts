import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { InfoDrawer } from '../../shared/ui/info-drawer/info-drawer';

@Component({
  imports: [TranslocoPipe, InfoDrawer],
  selector: 'orbit-footer',
  styleUrl: './footer.scss',
  templateUrl: './footer.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  protected readonly currentYear = new Date().getFullYear();
  protected readonly privacyOpen = signal(false);
}
