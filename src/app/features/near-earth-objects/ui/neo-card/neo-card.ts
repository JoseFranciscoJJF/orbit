import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { TranslocoPipe } from '@jsverse/transloco';
import { NearEarthObject } from '../../domain/near-earth-object';
import { HazardBadge } from '../hazard-badge/hazard-badge';

@Component({
  selector: 'orbit-neo-card',
  standalone: true,
  imports: [DatePipe, DecimalPipe, TranslocoPipe, HazardBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="orbit-neo-card">
      <header class="orbit-neo-card__header">
        <div class="orbit-neo-card__badges">
          <orbit-hazard-badge [hazard]="neo().hazardAssessment" />
        </div>
        <h2 class="orbit-neo-card__name">{{ neo().name }}</h2>
      </header>

      @if (neo().closeApproaches[0]; as approach) {
        <dl class="orbit-neo-card__data">
          <div class="orbit-neo-card__row">
            <dt>{{ 'neo.card.closest-approach' | transloco }}</dt>
            <dd class="orbit-numeric">{{ approach.date.value | date: 'd MMM yyyy' }}</dd>
          </div>
          <div class="orbit-neo-card__row">
            <dt>{{ 'neo.card.miss-distance' | transloco }}</dt>
            <dd class="orbit-numeric">
              {{ approach.missDistance.km | number: '1.0-0' }} km
              <span class="orbit-neo-card__lunar">
                ({{ approach.missDistance.lunar | number: '1.1-1' }} LD)
              </span>
            </dd>
          </div>
          <div class="orbit-neo-card__row">
            <dt>{{ 'neo.card.velocity' | transloco }}</dt>
            <dd class="orbit-numeric">{{ approach.relativeVelocity.kmPerSecond | number: '1.1-1' }} km/s</dd>
          </div>
          <div class="orbit-neo-card__row">
            <dt>{{ 'neo.card.diameter' | transloco }}</dt>
            <dd class="orbit-numeric">
              {{ neo().estimatedDiameter.minKm | number: '1.0-3' }} –
              {{ neo().estimatedDiameter.maxKm | number: '1.0-3' }} km
            </dd>
          </div>
        </dl>
      }
    </article>
  `,
  styles: [
    `
      .orbit-neo-card {
        padding: var(--space-5);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: var(--color-surface-1);
        transition: border-color var(--duration-fast) var(--easing-standard);

        &:hover {
          border-color: var(--color-text-tertiary);
        }
      }

      .orbit-neo-card__header {
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
        margin-bottom: var(--space-4);
      }

      .orbit-neo-card__badges {
        display: flex;
        gap: var(--space-2);
        min-height: 1.5rem;
      }

      .orbit-neo-card__name {
        font-size: var(--font-size-base);
        font-weight: var(--font-weight-medium);
        color: var(--color-text-primary);
        margin: 0;
        font-family: var(--font-family-mono);
        letter-spacing: 0.02em;
      }

      .orbit-neo-card__data {
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
        margin: 0;
      }

      .orbit-neo-card__row {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: var(--space-4);

        dt {
          font-size: var(--font-size-xs);
          color: var(--color-text-tertiary);
          text-transform: uppercase;
          letter-spacing: 0.06em;
          flex-shrink: 0;
        }

        dd {
          font-size: var(--font-size-sm);
          color: var(--color-text-secondary);
          margin: 0;
          text-align: right;
        }
      }

      .orbit-neo-card__lunar {
        font-size: var(--font-size-xs);
        color: var(--color-text-tertiary);
        margin-left: var(--space-1);
      }
    `,
  ],
})
export class NeoCard {
  readonly neo = input.required<NearEarthObject>();
}
