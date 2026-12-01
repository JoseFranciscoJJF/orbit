import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CalendarDate } from '../../../../shared/domain/calendar-date';

@Component({
  selector: 'orbit-date-navigator',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="orbit-date-nav" [attr.aria-label]="'astronomy.date-navigator.aria' | transloco">
      <button
        class="orbit-date-nav__btn"
        type="button"
        [disabled]="isPrevDisabled()"
        (click)="onPrev()"
        [attr.aria-label]="('astronomy.date-navigator.prev' | transloco) + ' — ' + ('astronomy.date-navigator.prev.aria' | transloco)"
      >
        {{ 'astronomy.date-navigator.prev' | transloco }}
      </button>

      <time class="orbit-date-nav__date orbit-numeric" [dateTime]="date().value">
        {{ date().value }}
      </time>

      <button
        class="orbit-date-nav__btn"
        type="button"
        [disabled]="isNextDisabled()"
        (click)="onNext()"
        [attr.aria-label]="('astronomy.date-navigator.next' | transloco) + ' — ' + ('astronomy.date-navigator.next.aria' | transloco)"
      >
        {{ 'astronomy.date-navigator.next' | transloco }}
      </button>
    </nav>
  `,
  styles: [
    `
      .orbit-date-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-4);
        padding: var(--space-3) 0;
        border-top: 1px solid var(--color-border);
        border-bottom: 1px solid var(--color-border);
      }

      .orbit-date-nav__date {
        font-size: var(--font-size-sm);
        color: var(--color-text-tertiary);
        letter-spacing: 0.08em;
      }

      .orbit-date-nav__btn {
        background: transparent;
        border: none;
        color: var(--color-text-secondary);
        font-family: var(--font-family-sans);
        font-size: var(--font-size-sm);
        font-weight: var(--font-weight-medium);
        cursor: pointer;
        padding: var(--space-1) 0;
        transition: color var(--duration-fast) var(--easing-standard);

        &:hover:not(:disabled) {
          color: var(--color-text-primary);
        }

        &:disabled {
          opacity: var(--opacity-disabled);
          cursor: not-allowed;
        }

        &:focus-visible {
          outline: 2px solid var(--color-focus-ring);
          outline-offset: 2px;
          border-radius: var(--radius-sm);
        }
      }
    `,
  ],
})
export class DateNavigator {
  readonly date = input.required<CalendarDate>();
  readonly minDate = input<CalendarDate>(CalendarDate.fromString('1995-06-16'));
  readonly maxDate = input<CalendarDate>(CalendarDate.today());

  readonly navigate = output<CalendarDate>();

  protected readonly isPrevDisabled = computed(
    () => !this.date().isAfter(this.minDate()),
  );

  protected readonly isNextDisabled = computed(
    () => !this.date().isBefore(this.maxDate()),
  );

  protected onPrev(): void {
    this.navigate.emit(this.date().addDays(-1));
  }

  protected onNext(): void {
    this.navigate.emit(this.date().addDays(1));
  }
}
