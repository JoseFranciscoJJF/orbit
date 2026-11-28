import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

export interface FallbackImageEntry {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}

// Self-hosted, served from the app's own origin/CDN — deliberately not an external image
// service, so this cannot fail for the same reason it exists to protect against
// (research.md §6/§5). Real NASA/public-domain photos, not generic stock.
const FALLBACK_IMAGES: readonly FallbackImageEntry[] = [
  { src: '/images/fallback/carina-nebula-jwst.jpg', alt: 'Cosmic Cliffs in the Carina Nebula, imaged by the James Webb Space Telescope', width: 1920, height: 1111 },
  { src: '/images/fallback/eagle-nebula-pillars.jpg', alt: 'Pillars of Creation in the Eagle Nebula', width: 1787, height: 1920 },
  { src: '/images/fallback/andromeda-galaxy.jpg', alt: 'The Andromeda Galaxy', width: 1920, height: 1920 },
  { src: '/images/fallback/jupiter-great-red-spot.jpg', alt: "Jupiter's Great Red Spot, illustrated from Juno mission data", width: 1920, height: 1280 },
  { src: '/images/fallback/crab-nebula.jpg', alt: 'The Crab Nebula supernova remnant', width: 1920, height: 1920 },
];

function dayOfYear(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  return Math.floor((date.getTime() - start) / 86_400_000);
}

@Component({
  selector: 'orbit-fallback-image',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="orbit-fallback-image">
      <img
        class="orbit-fallback-image__img"
        [src]="entry().src"
        [alt]="entry().alt"
        [attr.width]="entry().width"
        [attr.height]="entry().height"
        loading="lazy"
      />
      <figcaption class="orbit-fallback-image__caption">
        {{ ('fallback.' + reason() + '.caption') | transloco }}
      </figcaption>
    </figure>
  `,
  styles: [
    `
      @use 'tokens';

      .orbit-fallback-image {
        margin: 0;
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
      }

      .orbit-fallback-image__img {
        display: block;
        width: 100%;
        height: auto;
        border-radius: var(--radius-md);
        background: var(--color-surface-1);

        @media (min-width: tokens.$breakpoint-md) {
          height: min(70vh, 900px);
          object-fit: cover;
        }
      }

      .orbit-fallback-image__caption {
        font-size: var(--font-size-xs);
        color: var(--color-text-tertiary);
        font-style: italic;
      }
    `,
  ],
})
export class FallbackImage {
  readonly reason = input.required<'low-quality' | 'provider-error'>();

  // Deterministic, not Math.random() — must resolve identically on server and client for
  // the same day, or SSR/hydration would pick different images and throw NG0500 (this
  // project's own documented hydration-mismatch history, orbit-context.md SESSION-011).
  protected readonly entry = computed<FallbackImageEntry>(() => {
    const index = dayOfYear(new Date()) % FALLBACK_IMAGES.length;
    return FALLBACK_IMAGES[index];
  });
}
