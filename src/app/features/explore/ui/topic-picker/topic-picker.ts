import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IMAGE_TOPICS, ImageTopicId } from '../../domain/image-topic';

@Component({
  selector: 'orbit-topic-picker',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="orbit-topic-picker" role="group" [attr.aria-label]="'explore.topic-picker.aria' | transloco">
      @for (topic of topics; track topic.id) {
        <button
          class="orbit-topic-picker__btn"
          type="button"
          [class.is-active]="selected() === topic.id"
          [attr.aria-pressed]="selected() === topic.id"
          (click)="topicSelected.emit(topic.id)"
        >
          {{ topic.labelKey | transloco }}
        </button>
      }
    </div>
  `,
  styles: [
    `
      .orbit-topic-picker {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-2);
      }

      .orbit-topic-picker__btn {
        padding: var(--space-2) var(--space-4);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: transparent;
        color: var(--color-text-secondary);
        font-family: var(--font-family-sans);
        font-size: var(--font-size-sm);
        cursor: pointer;
        transition:
          color var(--duration-fast) var(--easing-standard),
          border-color var(--duration-fast) var(--easing-standard),
          background var(--duration-fast) var(--easing-standard);

        &:hover {
          color: var(--color-text-primary);
          border-color: var(--color-text-tertiary);
        }

        &:focus-visible {
          outline: 2px solid var(--color-focus-ring);
          outline-offset: 2px;
        }

        &.is-active {
          background: color-mix(in srgb, var(--color-accent-blue) 18%, transparent);
          border-color: var(--color-accent-blue);
          color: var(--color-text-primary);
        }
      }
    `,
  ],
})
export class TopicPicker {
  readonly selected = input<ImageTopicId | null>(null);
  readonly topicSelected = output<ImageTopicId>();

  protected readonly topics = IMAGE_TOPICS;
}
