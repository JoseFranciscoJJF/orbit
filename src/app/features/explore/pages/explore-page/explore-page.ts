import { ChangeDetectionStrategy, Component, effect, inject, resource, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { GALLERY_REPOSITORY, GallerySearchResult } from '../../domain/gallery.repository';
import { ImageTopicId } from '../../domain/image-topic';
import { DiscoveredImage } from '../../domain/discovered-image';
import { SearchDiscoveredImagesByTopic } from '../../application/search-discovered-images-by-topic';
import { shuffle } from '../../application/shuffle-pool';
import { discoveredImageToMediaDetail } from './discovered-image-to-media-detail';
import { TopicPicker } from '../../ui/topic-picker/topic-picker';
import { ImageTile } from '../../ui/image-tile/image-tile';
import { Container } from '../../../../shared/ui/container/container';
import { Stack } from '../../../../shared/ui/stack/stack';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { ErrorState } from '../../../../shared/ui/error-state/error-state';
import { DetailDrawer } from '../../../../shared/ui/detail-drawer/detail-drawer';
import { MediaDetail } from '../../../../shared/domain/media-detail';
import { ANALYTICS_PORT } from '../../../../core/analytics/analytics.port';

const SLICE_SIZE = 12;

@Component({
  selector: 'orbit-explore-page',
  standalone: true,
  imports: [
    TopicPicker,
    ImageTile,
    Container,
    Stack,
    Skeleton,
    EmptyState,
    ErrorState,
    DetailDrawer,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <orbit-container size="wide">
      <orbit-stack gap="var(--space-6)">
        <h1 class="orbit-explore__heading">{{ 'explore.heading' | transloco }}</h1>
        <p class="orbit-explore__intro">{{ 'explore.intro' | transloco }}</p>

        <orbit-topic-picker [selected]="selectedTopic()" (topicSelected)="onTopicSelected($event)" />

        @if (selectedTopic()) {
          @if (searchResource.isLoading() && shown().length === 0) {
            <div class="orbit-explore__grid">
              @for (i of skeletonSlots; track i) {
                <orbit-skeleton height="240px" [radius]="'var(--radius-md)'" />
              }
            </div>
          } @else if (searchResource.error() && shown().length === 0) {
            <orbit-error-state
              [title]="'explore.error.title' | transloco"
              [retryLabel]="'common.retry' | transloco"
              (retry)="searchResource.reload()"
            />
          } @else if (shown().length === 0 && !hasMoreFromServer()) {
            <orbit-empty-state
              [title]="'explore.empty.title' | transloco"
              [body]="'explore.empty.body' | transloco"
            />
          } @else {
            <div class="orbit-explore__grid">
              @for (image of shown(); track image.nasaId) {
                <orbit-image-tile [image]="image" (opened)="onImageOpened($event)" />
              }
            </div>

            @if (searchResource.error()) {
              <orbit-error-state
                [compact]="true"
                [title]="'explore.error.title' | transloco"
                [retryLabel]="'common.retry' | transloco"
                (retry)="searchResource.reload()"
              />
            }

            @if (endOfResults()) {
              <p class="orbit-explore__end">{{ 'explore.end-of-results' | transloco }}</p>
            } @else {
              <button
                class="orbit-explore__see-more"
                type="button"
                [disabled]="searchResource.isLoading()"
                (click)="onSeeMore()"
              >
                {{ 'explore.see-more' | transloco }}
              </button>
            }
          }
        }
      </orbit-stack>
    </orbit-container>

    <orbit-detail-drawer [content]="openDetail()" source="explore" (closed)="openDetail.set(null)" />
  `,
  styles: [
    `
      .orbit-explore__intro {
        max-width: 60ch;
        font-size: var(--font-size-sm);
        color: var(--color-text-secondary);
        line-height: var(--line-height-relaxed);
        margin: 0;
      }

      .orbit-explore__heading {
        font-size: var(--font-size-2xl);
        font-family: var(--font-family-serif);
        font-weight: var(--font-weight-semibold);
        color: var(--color-text-primary);
        margin: 0;
      }

      .orbit-explore__grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: var(--space-4);
      }

      .orbit-explore__see-more {
        align-self: flex-start;
        padding: var(--space-2) var(--space-5);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: transparent;
        color: var(--color-text-secondary);
        font-size: var(--font-size-sm);
        cursor: pointer;

        &:hover:not(:disabled) {
          color: var(--color-text-primary);
          border-color: var(--color-text-tertiary);
        }

        &:disabled {
          opacity: var(--opacity-disabled);
          cursor: not-allowed;
        }

        &:focus-visible {
          outline: 2px solid var(--color-focus-ring);
          outline-offset: 2px;
        }
      }

      .orbit-explore__end {
        font-size: var(--font-size-sm);
        color: var(--color-text-tertiary);
        text-align: center;
      }
    `,
  ],
})
export class ExplorePage {
  private readonly galleryRepository = inject(GALLERY_REPOSITORY);
  private readonly searchUseCase = inject(SearchDiscoveredImagesByTopic);
  private readonly analytics = inject(ANALYTICS_PORT);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly transloco = inject(TranslocoService);

  protected readonly skeletonSlots = Array.from({ length: SLICE_SIZE }, (_, i) => i);

  protected readonly selectedTopic = signal<ImageTopicId | null>(null);
  private readonly requestedPage = signal(1);

  protected readonly pool = signal<DiscoveredImage[]>([]);
  protected readonly shown = signal<DiscoveredImage[]>([]);
  protected readonly hasMoreFromServer = signal(true);
  protected readonly endOfResults = signal(false);
  protected readonly openDetail = signal<MediaDetail | null>(null);

  // Not a signal — plain dedupe guard so the merge-effect below only processes each
  // resource result once, even though it also reads isLoading()/error() (unrelated signal
  // changes would otherwise re-run it against the same already-merged value).
  private lastMergedResult: GallerySearchResult | undefined;

  protected readonly searchResource = resource({
    params: () => {
      const topic = this.selectedTopic();
      return topic ? { topic, page: this.requestedPage() } : undefined;
    },
    loader: ({ params }) => this.searchUseCase.execute(params.topic, params.page),
  });

  constructor() {
    effect(() => {
      if (this.searchResource.isLoading() || this.searchResource.error()) return;
      const result = this.searchResource.value();
      if (!result || result === this.lastMergedResult) return;
      this.lastMergedResult = result;
      this.pool.update((p) => [...p, ...shuffle(result.items)]);
      this.hasMoreFromServer.set(result.hasMore);
      this.advance();
    });

    effect(() => {
      const title = this.transloco.translate('explore.page.title');
      const description = this.transloco.translate('explore.page.description');
      this.titleService.setTitle(title);
      this.metaService.updateTag({ name: 'description', content: description });
    });
  }

  protected onTopicSelected(topic: ImageTopicId): void {
    this.analytics.track({ name: 'explore_topic_selected', topic });
    this.selectedTopic.set(topic);
    this.requestedPage.set(1);
    this.pool.set([]);
    this.shown.set([]);
    this.hasMoreFromServer.set(true);
    this.endOfResults.set(false);
    this.lastMergedResult = undefined;
  }

  protected onSeeMore(): void {
    // In-flight guard — ignore repeated clicks while a page fetch is already running
    // (spec Edge Case: rapid clicks must never flood duplicate requests).
    if (this.searchResource.isLoading()) return;

    const topic = this.selectedTopic();
    if (topic) this.analytics.track({ name: 'explore_see_more_clicked', topic });

    if (this.pool().length > 0) {
      this.advance();
      return;
    }
    if (this.hasMoreFromServer()) {
      this.requestedPage.update((p) => p + 1);
      return;
    }
    this.endOfResults.set(true);
  }

  // Monotonic token guarding against a real race: with no loading feedback between click
  // and drawer-open, a user who clicks a second image before the first's full-resolution
  // fetch resolves could end up seeing the FIRST click's (slower) result overwrite the
  // SECOND click's (faster) one — "I clicked X, Y opened" — reported live, 2026-11-29.
  // Verified the Worker/NASA asset-resolution itself is correct (compared 150+ id pairs +
  // 5 full visual comparisons, zero mismatches) — this is a frontend ordering bug, not a
  // data bug.
  private openRequestToken = 0;

  protected async onImageOpened(image: DiscoveredImage): Promise<void> {
    const token = ++this.openRequestToken;
    // Open immediately with the thumbnail already on screen — gives instant feedback
    // (no more "nothing happened, did my click register?") and reads as a deliberate
    // progressive quality upgrade rather than an error when the full-res image arrives.
    this.openDetail.set(discoveredImageToMediaDetail(image, image.thumbnailUrl));
    try {
      const fullImageUrl = await this.galleryRepository.getFullImageUrl(image.nasaId);
      if (token !== this.openRequestToken) return; // superseded by a later click — discard
      this.openDetail.set(discoveredImageToMediaDetail(image, fullImageUrl));
    } catch {
      // Already showing the thumbnail fallback — nothing more to do.
    }
  }

  private advance(): void {
    const current = this.pool();
    if (current.length === 0) return;
    this.shown.set(current.slice(0, SLICE_SIZE));
    this.pool.set(current.slice(SLICE_SIZE));
    this.endOfResults.set(false);
  }
}
