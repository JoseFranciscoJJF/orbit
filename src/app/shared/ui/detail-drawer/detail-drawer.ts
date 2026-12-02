import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input, output, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MediaDetail } from '../../domain/media-detail';
import { MediaViewer } from '../media-viewer/media-viewer';
import { TranslatableText } from '../translatable-text/translatable-text';
import { ANALYTICS_PORT } from '../../../core/analytics/analytics.port';
import { DetailDrawerSource } from '../../../core/analytics/analytics-event';

@Component({
  selector: 'orbit-detail-drawer',
  standalone: true,
  imports: [MediaViewer, TranslocoPipe, TranslatableText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Backdrop click-to-dismiss on the native dialog itself — Escape and focus-trap
         are already handled natively by showModal() (research.md §1), not by this handler. -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <dialog
      #dialog
      class="orbit-detail-drawer"
      (click)="onBackdropClick($event)"
      (close)="closed.emit()"
    >
      @if (content(); as detail) {
        <button
          class="orbit-detail-drawer__close"
          type="button"
          (click)="requestClose()"
        >
          <span aria-hidden="true">&times;</span>
          {{ 'detail-drawer.close' | transloco }}
        </button>

        <orbit-media-viewer
          class="orbit-detail-drawer__media"
          type="image"
          [url]="detail.imageUrl"
          [alt]="detail.title"
        />

        <h2 class="orbit-detail-drawer__title">{{ detail.title }}</h2>

        @if (detail.explanation) {
          <orbit-translatable-text class="orbit-detail-drawer__explanation" [text]="detail.explanation" />
        }

        @if (detail.creditLabel) {
          <p class="orbit-detail-drawer__credit">© {{ detail.creditLabel }}</p>
        }

        @if (detail.credit.kind === 'public-domain') {
          <a
            class="orbit-detail-drawer__action"
            [href]="detail.imageUrl"
            download
            target="_blank"
            rel="noopener"
            (click)="trackDownload()"
          >
            {{ 'detail-drawer.download' | transloco }}
          </a>
        } @else {
          <a
            class="orbit-detail-drawer__action"
            [href]="detail.credit.sourceUrl"
            target="_blank"
            rel="noopener noreferrer"
            (click)="trackViewSource()"
          >
            {{ 'detail-drawer.view-source' | transloco }}
          </a>
        }
      }
    </dialog>
  `,
  styles: [
    `
      @use 'tokens';

      .orbit-detail-drawer {
        position: fixed;
        inset: 0;
        margin: 0;
        padding: var(--space-5);
        max-width: 100%;
        width: 100%;
        max-height: 85vh;
        border: none;
        border-top: 1px solid var(--color-border);
        border-radius: var(--radius-lg) var(--radius-lg) 0 0;
        background: var(--color-bg);
        color: var(--color-text-primary);
        overflow-y: auto;

        // Bottom sheet by default (mobile) — rises from the bottom edge, per FR-016.
        inset-block-start: auto;

        // The native UA stylesheet hides a dialog entirely via dialog:not([open]) with
        // display: none. "display" must only be set here, scoped to [open], or it
        // silently overrides that default and the dialog never actually hides even when
        // .open correctly becomes false (found live via Playwright, tasks.md T011).
        &[open] {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        &::backdrop {
          background: rgba(5, 7, 12, 0.7);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
        }

        @media (min-width: tokens.$breakpoint-md) {
          // Side panel on desktop — same breakpoint already used by MediaViewer/FallbackImage.
          inset-block: 0;
          inset-inline-start: auto;
          margin: 0;
          margin-inline-start: auto;
          width: 480px;
          max-width: 480px;
          max-height: 100vh;
          border-top: none;
          border-inline-start: 1px solid var(--color-border);
          border-radius: 0;
        }
      }

      .orbit-detail-drawer__close {
        align-self: flex-end;
        display: flex;
        align-items: center;
        gap: var(--space-2);
        padding: var(--space-1) var(--space-3);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: transparent;
        color: var(--color-text-secondary);
        font-size: var(--font-size-sm);
        font-family: var(--font-family-sans);
        cursor: pointer;

        span {
          font-size: var(--font-size-lg);
          line-height: 1;
        }

        &:hover {
          color: var(--color-text-primary);
          border-color: var(--color-text-tertiary);
        }

        &:focus-visible {
          outline: 2px solid var(--color-focus-ring);
          outline-offset: 2px;
        }
      }

      .orbit-detail-drawer__title {
        margin: 0;
        font-size: var(--font-size-xl);
        font-family: var(--font-family-serif);
        font-weight: var(--font-weight-semibold);
        color: var(--color-text-primary);
      }

      .orbit-detail-drawer__explanation {
        margin: 0;
        font-size: var(--font-size-base);
        color: var(--color-text-secondary);
        line-height: var(--line-height-relaxed);
      }

      .orbit-detail-drawer__credit {
        margin: 0;
        font-size: var(--font-size-xs);
        color: var(--color-text-tertiary);
      }

      .orbit-detail-drawer__action {
        align-self: flex-start;
        padding: var(--space-2) var(--space-5);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: transparent;
        color: var(--color-text-secondary);
        font-size: var(--font-size-sm);
        text-decoration: none;
        cursor: pointer;

        &:hover {
          color: var(--color-text-primary);
          border-color: var(--color-text-tertiary);
        }

        &:focus-visible {
          outline: 2px solid var(--color-focus-ring);
          outline-offset: 2px;
        }
      }
    `,
  ],
})
export class DetailDrawer {
  readonly content = input<MediaDetail | null>(null);
  readonly source = input<DetailDrawerSource>('astronomy');
  readonly closed = output<void>();

  private readonly dialogEl = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly analytics = inject(ANALYTICS_PORT);

  constructor() {
    // Native <dialog>.showModal()/close() give focus-trap, Escape-to-close and
    // return-focus-to-trigger for free in real browsers (research.md §1) — but jsdom
    // (this project's unit-test environment, Vitest) has no implementation of either
    // method at all (confirmed: throws "not a function"), so both calls are feature-detected
    // and fall back to plain attribute toggling. The fallback has none of the native
    // behavior (no real modal semantics) — that's expected and acceptable: Escape/focus-trap
    // correctness is verified in a real browser instead (tasks.md T011, Playwright).
    effect(() => {
      const dialog = this.dialogEl().nativeElement;
      if (this.content()) {
        if (!dialog.open) {
          if (typeof dialog.showModal === 'function') {
            dialog.showModal();
          } else {
            dialog.setAttribute('open', '');
          }
          this.analytics.track({ name: 'detail_drawer_opened', source: this.source() });
        }
      } else if (dialog.open) {
        this.closeNative(dialog);
      }
    });
  }

  protected trackDownload(): void {
    this.analytics.track({ name: 'media_download_clicked', source: this.source() });
  }

  protected trackViewSource(): void {
    this.analytics.track({ name: 'media_source_viewed', source: this.source() });
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === this.dialogEl().nativeElement) {
      this.requestClose();
    }
  }

  protected requestClose(): void {
    this.closeNative(this.dialogEl().nativeElement);
  }

  private closeNative(dialog: HTMLDialogElement): void {
    if (typeof dialog.close === 'function') {
      // Fires the native 'close' event, bound to `closed.emit()` above — single source of
      // truth, same path Escape/native backdrop-dismiss ends up using in a real browser.
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      this.closed.emit();
    }
  }
}
