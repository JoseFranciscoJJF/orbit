import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { HazardAssessment } from '../../domain/hazard-assessment';

@Component({
  selector: 'orbit-hazard-badge',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (hazard().isPotentiallyHazardous) {
      <span
        class="orbit-hazard-badge orbit-hazard-badge--hazardous"
        [title]="'neo.hazard.explanation' | transloco"
      >
        {{ 'neo.hazard.potentially-hazardous' | transloco }}
      </span>
    }
    @if (hazard().isSentryObject) {
      <span
        class="orbit-hazard-badge orbit-hazard-badge--sentry"
        [title]="'neo.hazard.sentry-explanation' | transloco"
      >
        {{ 'neo.hazard.sentry' | transloco }}
      </span>
    }
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      .orbit-hazard-badge {
        display: inline-block;
        padding: var(--space-1) var(--space-2);
        border-radius: var(--radius-sm);
        font-size: var(--font-size-xs);
        font-weight: var(--font-weight-medium);
        letter-spacing: 0.06em;
        text-transform: uppercase;
        cursor: help;
      }

      .orbit-hazard-badge--hazardous {
        color: var(--color-hazard);
        background: color-mix(in srgb, var(--color-hazard) 12%, transparent);
        border: 1px solid color-mix(in srgb, var(--color-hazard) 30%, transparent);
      }

      .orbit-hazard-badge--sentry {
        color: var(--color-text-tertiary);
        background: color-mix(in srgb, var(--color-text-tertiary) 10%, transparent);
        border: 1px solid color-mix(in srgb, var(--color-text-tertiary) 20%, transparent);
      }
    `,
  ],
})
export class HazardBadge {
  readonly hazard = input.required<HazardAssessment>();
}
