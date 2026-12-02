import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FallbackImage } from '../fallback-image/fallback-image';

// Below this, a "200 OK" image is treated as unusable rather than real content (FR-004,
// research.md §4/clarify). Threshold, not a cross-browser image-processing check.
const MIN_QUALITY_DIMENSION = 600;

@Component({
  selector: 'orbit-media-viewer',
  standalone: true,
  imports: [FallbackImage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (type() === 'image') {
      <div class="orbit-media-viewer orbit-media-viewer--image">
        @if (degraded()) {
          <orbit-fallback-image reason="low-quality" />
        } @else {
          <img
            class="orbit-media-viewer__img"
            [src]="displayUrl()"
            [alt]="alt()"
            loading="lazy"
            (load)="onLoad($event)"
            [class.is-loaded]="loaded()"
          />
          @if (hdUrl() && !showHd()) {
            <button
              class="orbit-media-viewer__hd-btn"
              type="button"
              (click)="showHd.set(true)"
              aria-label="Ver imagem em alta definição"
            >
              HD
            </button>
          }
        }
      </div>
    } @else {
      <div class="orbit-media-viewer orbit-media-viewer--video">
        <iframe
          class="orbit-media-viewer__iframe"
          [src]="embedUrl()"
          [title]="alt()"
          frameborder="0"
          allowfullscreen
          loading="lazy"
        ></iframe>
      </div>
    }
  `,
  styles: [
    `
      @use 'tokens';

      .orbit-media-viewer {
        width: 100%;
        border-radius: var(--radius-md);
        overflow: hidden;
        background: var(--color-surface-1);
      }

      .orbit-media-viewer--image {
        position: relative;
        min-height: 200px;

        @media (min-width: tokens.$breakpoint-md) {
          min-height: min(70vh, 900px);
        }
      }

      .orbit-media-viewer__img {
        display: block;
        width: 100%;
        height: auto;
        opacity: 0;
        transition: opacity var(--duration-slow) var(--easing-decelerate);

        @media (min-width: tokens.$breakpoint-md) {
          height: min(70vh, 900px);
          object-fit: cover;
        }

        &.is-loaded {
          opacity: 1;
        }
      }

      .orbit-media-viewer__hd-btn {
        position: absolute;
        bottom: var(--space-3);
        right: var(--space-3);
        padding: var(--space-1) var(--space-3);
        background: rgba(5, 7, 12, 0.7);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-sm);
        color: var(--color-text-secondary);
        font-family: var(--font-family-mono);
        font-size: var(--font-size-xs);
        cursor: pointer;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        transition:
          color var(--duration-fast) var(--easing-standard),
          border-color var(--duration-fast) var(--easing-standard);

        &:hover {
          color: var(--color-text-primary);
          border-color: var(--color-text-tertiary);
        }

        &:focus-visible {
          outline: 2px solid var(--color-focus-ring);
          outline-offset: 2px;
        }
      }

      .orbit-media-viewer--video {
        aspect-ratio: 16 / 9;
        position: relative;
      }

      .orbit-media-viewer__iframe {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border: none;
      }
    `,
  ],
})
export class MediaViewer {
  readonly type = input.required<'image' | 'video'>();
  readonly url = input.required<string>();
  readonly hdUrl = input<string | undefined>(undefined);
  readonly alt = input<string>('');

  private readonly sanitizer = inject(DomSanitizer);

  protected readonly showHd = signal(false);
  protected readonly loaded = signal(false);
  protected readonly degraded = signal(false);

  protected readonly displayUrl = computed(() =>
    this.showHd() && this.hdUrl() ? this.hdUrl()! : this.url(),
  );

  // Only ever trust a URL we built ourselves from a captured YouTube video ID — never
  // the raw `url` straight from the NASA API. An unrecognised video URL falls back to
  // 'about:blank' instead of bypassing Angular's sanitiser for an untrusted external string.
  protected readonly embedUrl = computed((): SafeResourceUrl => {
    const url = this.url();
    const videoId =
      url.match(/youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]+)/)?.[1] ??
      url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/)?.[1];
    const safeEmbed = videoId ? `https://www.youtube.com/embed/${videoId}` : 'about:blank';
    return this.sanitizer.bypassSecurityTrustResourceUrl(safeEmbed);
  });

  protected onLoad(event: Event): void {
    const img = event.target as HTMLImageElement;
    // Swap BEFORE marking loaded, so the degraded asset never gets its fade-in commit —
    // the user only ever sees the final, resolved choice (research.md §4, FR-011: no CLS).
    if (img.naturalWidth < MIN_QUALITY_DIMENSION || img.naturalHeight < MIN_QUALITY_DIMENSION) {
      this.degraded.set(true);
      return;
    }
    this.loaded.set(true);
  }
}
