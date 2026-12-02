import { ChangeDetectionStrategy, Component, ElementRef, effect, input, output, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

// Same shell/mechanics as shared/ui/detail-drawer/ (native <dialog>, bottom sheet mobile /
// side panel desktop, Escape/backdrop/close-button) — but for arbitrary projected content
// instead of a fixed MediaDetail shape. Born directly in shared/ since it already has 2
// consumers at design time (footer "Privacidade" link today; any future short, on-demand
// panel reaching for the same visual language rather than a brand-new full page).
@Component({
  selector: 'orbit-info-drawer',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Backdrop click-to-dismiss on the native dialog itself — Escape and focus-trap
         are already handled natively by showModal() (research.md §1), not by this handler. -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <dialog
      #dialog
      class="orbit-info-drawer"
      (click)="onBackdropClick($event)"
      (close)="closed.emit()"
    >
      @if (open()) {
        <button
          class="orbit-info-drawer__close"
          type="button"
          (click)="requestClose()"
        >
          <span aria-hidden="true">&times;</span>
          {{ 'detail-drawer.close' | transloco }}
        </button>

        @if (title()) {
          <h2 class="orbit-info-drawer__title">{{ title() }}</h2>
        }

        <div class="orbit-info-drawer__body">
          <ng-content />
        </div>
      }
    </dialog>
  `,
  styles: [
    `
      @use 'tokens';

      .orbit-info-drawer {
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

        inset-block-start: auto;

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

      .orbit-info-drawer__close {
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

      .orbit-info-drawer__title {
        margin: 0;
        font-size: var(--font-size-xl);
        font-family: var(--font-family-serif);
        font-weight: var(--font-weight-semibold);
        color: var(--color-text-primary);
      }

      .orbit-info-drawer__body {
        font-size: var(--font-size-sm);
        color: var(--color-text-secondary);
        line-height: var(--line-height-relaxed);

        :first-child {
          margin-top: 0;
        }
      }
    `,
  ],
})
export class InfoDrawer {
  readonly open = input<boolean>(false);
  readonly title = input<string | undefined>(undefined);
  readonly closed = output<void>();

  private readonly dialogEl = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    // Same jsdom-safe feature-detection as DetailDrawer — see that component for the
    // full rationale (showModal()/close() aren't implemented in the Vitest environment).
    effect(() => {
      const dialog = this.dialogEl().nativeElement;
      if (this.open()) {
        if (!dialog.open) {
          if (typeof dialog.showModal === 'function') {
            dialog.showModal();
          } else {
            dialog.setAttribute('open', '');
          }
        }
      } else if (dialog.open) {
        this.closeNative(dialog);
      }
    });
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
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      this.closed.emit();
    }
  }
}
