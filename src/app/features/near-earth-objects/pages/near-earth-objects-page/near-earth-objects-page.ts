import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  resource,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { map } from 'rxjs';
import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { SearchNearEarthObjects } from '../../application/search-near-earth-objects';
import { NearEarthObject } from '../../domain/near-earth-object';
import { NeoCard } from '../../ui/neo-card/neo-card';
import { Container } from '../../../../shared/ui/container/container';
import { Stack } from '../../../../shared/ui/stack/stack';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { ErrorState } from '../../../../shared/ui/error-state/error-state';
import { FallbackImage } from '../../../../shared/ui/fallback-image/fallback-image';
import { ANALYTICS_PORT } from '../../../../core/analytics/analytics.port';

@Component({
  selector: 'orbit-near-earth-objects-page',
  standalone: true,
  imports: [
    NeoCard,
    Container,
    Stack,
    Skeleton,
    EmptyState,
    ErrorState,
    FallbackImage,
    TranslocoPipe,
    DatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <orbit-container size="wide">
      <orbit-stack gap="var(--space-6)">

        <h1 class="orbit-neo__heading">{{ 'neo.heading' | transloco }}</h1>
        <p class="orbit-neo__intro">{{ 'neo.intro' | transloco }}</p>

        <nav class="orbit-neo-week-nav" [attr.aria-label]="'neo.week-nav.aria' | transloco">
          <button
            class="orbit-neo-week-nav__btn"
            type="button"
            (click)="onNavigate(-1)"
            [attr.aria-label]="'neo.week-nav.prev.aria' | transloco"
          >
            {{ 'neo.week-nav.prev' | transloco }}
          </button>

          <span class="orbit-neo-week-nav__range orbit-numeric">
            {{ currentStart().value | date: 'd MMM' }}
            –
            {{ currentEnd().value | date: 'd MMM yyyy' }}
          </span>

          <button
            class="orbit-neo-week-nav__btn"
            type="button"
            (click)="onNavigate(1)"
            [attr.aria-label]="'neo.week-nav.next.aria' | transloco"
          >
            {{ 'neo.week-nav.next' | transloco }}
          </button>
        </nav>

        @if (neos.isLoading()) {
          <orbit-stack gap="var(--space-4)">
            @for (i of skeletons; track i) {
              <orbit-stack gap="var(--space-3)">
                <orbit-skeleton height="1rem" width="6rem" />
                <orbit-skeleton height="1.25rem" width="60%" />
                <orbit-skeleton height="4rem" />
              </orbit-stack>
            }
          </orbit-stack>
        } @else if (neos.error()) {
          <orbit-stack gap="var(--space-3)">
            <orbit-fallback-image reason="provider-error" />
            <orbit-error-state
              [compact]="true"
              [title]="'neo.error.title' | transloco"
              [retryLabel]="'common.retry' | transloco"
              [message]="errorMessage()"
              (retry)="neos.reload()"
            />
          </orbit-stack>
        } @else if (!sortedNeos().length) {
          <orbit-empty-state
            [title]="'neo.empty.title' | transloco"
            [body]="'neo.empty.body' | transloco"
          />
        } @else {
          <div class="orbit-neo-grid">
            @for (neo of sortedNeos(); track neo.id) {
              <orbit-neo-card [neo]="neo" />
            }
          </div>
        }

      </orbit-stack>
    </orbit-container>
  `,
  styles: [
    `
      @use 'tokens';

      .orbit-neo__heading {
        font-size: var(--font-size-2xl);
        font-family: var(--font-family-serif);
        font-weight: var(--font-weight-semibold);
        color: var(--color-text-primary);
        margin: 0;
      }

      .orbit-neo__intro {
        max-width: 60ch;
        font-size: var(--font-size-sm);
        color: var(--color-text-secondary);
        line-height: var(--line-height-relaxed);
        margin: 0;
      }

      .orbit-neo-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: var(--space-4);
      }

      .orbit-neo-week-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: var(--space-4);
        padding: var(--space-3) 0;
        border-top: 1px solid var(--color-border);
        border-bottom: 1px solid var(--color-border);
      }

      .orbit-neo-week-nav__range {
        font-size: var(--font-size-sm);
        color: var(--color-text-tertiary);
        letter-spacing: 0.08em;
        text-align: center;
        white-space: nowrap;

        @media (max-width: (tokens.$breakpoint-sm - 1)) {
          order: 3;
          flex: 1 0 100%;
          margin-top: var(--space-2);
        }
      }

      .orbit-neo-week-nav__btn {
        background: transparent;
        border: none;
        color: var(--color-text-secondary);
        font-family: var(--font-family-sans);
        font-size: var(--font-size-sm);
        font-weight: var(--font-weight-medium);
        cursor: pointer;
        padding: var(--space-1) 0;
        white-space: nowrap;
        transition: color var(--duration-fast) var(--easing-standard);

        &:hover {
          color: var(--color-text-primary);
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
export class NearEarthObjectsPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly transloco = inject(TranslocoService);
  private readonly search = inject(SearchNearEarthObjects);
  private readonly analytics = inject(ANALYTICS_PORT);

  protected readonly skeletons = [1, 2, 3, 4, 5];

  private readonly startParam = toSignal(
    this.route.queryParamMap.pipe(map((p) => p.get('start'))),
    { initialValue: null },
  );

  protected readonly currentStart = computed(() => {
    const raw = this.startParam();
    if (!raw) return CalendarDate.today();
    try {
      return CalendarDate.fromString(raw);
    } catch {
      return CalendarDate.today();
    }
  });

  protected readonly currentEnd = computed(() => this.currentStart().addDays(6));

  protected readonly neos = resource({
    params: () => ({ start: this.currentStart().value, end: this.currentEnd().value }),
    loader: ({ params }) => {
      const start = CalendarDate.fromString(params.start);
      const end = CalendarDate.fromString(params.end);
      return this.search.execute(start, end);
    },
  });

  protected readonly sortedNeos = computed((): NearEarthObject[] => {
    if (this.neos.error()) return [];
    const list = this.neos.value();
    if (!list) return [];
    return [...list].sort((a, b) => {
      const aDate = a.closeApproaches[0]?.date.value ?? '';
      const bDate = b.closeApproaches[0]?.date.value ?? '';
      if (aDate !== bDate) return aDate.localeCompare(bDate);
      return (a.closeApproaches[0]?.missDistance.km ?? Infinity) -
             (b.closeApproaches[0]?.missDistance.km ?? Infinity);
    });
  });

  protected readonly errorMessage = computed(() => {
    const err = this.neos.error();
    if (!err) return undefined;
    if (err instanceof Error) return err.message;
    return undefined;
  });

  constructor() {
    effect(() => {
      if (this.neos.isLoading()) return;
      const title = this.transloco.translate('neo.page.title.default');
      const desc = this.transloco.translate('neo.page.description.default');
      this.titleService.setTitle(title);
      this.metaService.updateTag({ name: 'description', content: desc });
      this.metaService.updateTag({ property: 'og:title', content: title });
      this.metaService.updateTag({ property: 'og:description', content: desc });
      this.metaService.updateTag({ property: 'og:type', content: 'website' });
    });
  }

  protected onNavigate(direction: -1 | 1): void {
    this.analytics.track({ name: 'neo_week_viewed', direction: direction === -1 ? 'prev' : 'next' });
    const next = this.currentStart().addDays(direction * 7);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { start: next.value },
      queryParamsHandling: 'merge',
    });
  }
}
