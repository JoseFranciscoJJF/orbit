import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { DiscoveredImage } from '../../domain/discovered-image';

@Component({
  selector: 'orbit-image-tile',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!loadFailed()) {
      <button
        class="orbit-image-tile"
        type="button"
        (click)="opened.emit(image())"
        [attr.aria-label]="'explore.tile.open-detail' | transloco"
      >
        <img
          class="orbit-image-tile__img"
          [src]="image().thumbnailUrl"
          [alt]="image().title"
          loading="lazy"
          (error)="loadFailed.set(true)"
        />
      </button>
    }
  `,
  styles: [
    `
      .orbit-image-tile {
        display: block;
        width: 100%;
        aspect-ratio: 1;
        padding: 0;
        border: none;
        border-radius: var(--radius-md);
        overflow: hidden;
        background: var(--color-surface-1);
        cursor: pointer;

        &:focus-visible {
          outline: 2px solid var(--color-focus-ring);
          outline-offset: 2px;
        }

        &:hover .orbit-image-tile__img {
          transform: scale(1.03);
        }
      }

      .orbit-image-tile__img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform var(--duration-base) var(--easing-standard);
      }
    `,
  ],
})
export class ImageTile {
  // Light check only (load-failure), never the 600px floor used by the Detail Drawer's
  // hero image — NASA's own search thumbnails are intentionally small (research.md §4).
  readonly image = input.required<DiscoveredImage>();
  readonly opened = output<DiscoveredImage>();

  protected readonly loadFailed = signal(false);
}
