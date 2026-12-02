import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  resource,
  signal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { map } from 'rxjs';
import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { MediaDetail } from '../../../../shared/domain/media-detail';
import { GetTodayAstronomicalObservation } from '../../application/get-today-astronomical-observation';
import { GetAstronomicalObservationByDate } from '../../application/get-astronomical-observation-by-date';
import { ObservationDetail } from '../../ui/observation-detail/observation-detail';
import { observationToMediaDetail } from '../../ui/observation-detail/observation-to-media-detail';
import { DateNavigator } from '../../ui/date-navigator/date-navigator';
import { Container } from '../../../../shared/ui/container/container';
import { Stack } from '../../../../shared/ui/stack/stack';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { ErrorState } from '../../../../shared/ui/error-state/error-state';
import { FallbackImage } from '../../../../shared/ui/fallback-image/fallback-image';
import { DetailDrawer } from '../../../../shared/ui/detail-drawer/detail-drawer';
import { ANALYTICS_PORT } from '../../../../core/analytics/analytics.port';

@Component({
  selector: 'orbit-astronomy-page',
  standalone: true,
  imports: [
    ObservationDetail,
    DateNavigator,
    Container,
    Stack,
    Skeleton,
    EmptyState,
    ErrorState,
    FallbackImage,
    DetailDrawer,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <orbit-container size="wide">
      <orbit-stack gap="var(--space-6)">
        @if (!dateParam()) {
          <p class="orbit-astronomy__intro">{{ 'astronomy.intro' | transloco }}</p>
        }

        <orbit-date-navigator
          [date]="currentDate()"
          [maxDate]="today"
          (navigate)="onNavigate($event)"
        />

        @if (observation.isLoading()) {
          <orbit-stack gap="var(--space-4)">
            <orbit-skeleton height="1.5rem" width="12rem" />
            <orbit-skeleton height="2.5rem" width="80%" />
            <orbit-skeleton height="480px" [radius]="'var(--radius-md)'" />
            <orbit-stack gap="var(--space-2)">
              <orbit-skeleton height="1rem" />
              <orbit-skeleton height="1rem" />
              <orbit-skeleton height="1rem" width="70%" />
            </orbit-stack>
          </orbit-stack>
        } @else if (observation.error()) {
          <orbit-stack gap="var(--space-3)">
            <orbit-fallback-image reason="provider-error" />
            <orbit-error-state
              [compact]="true"
              [title]="'astronomy.error.title' | transloco"
              [retryLabel]="'common.retry' | transloco"
              [message]="errorMessage()"
              (retry)="observation.reload()"
            />
          </orbit-stack>
        } @else if (!observation.value()) {
          <orbit-empty-state
            [title]="'astronomy.empty.title' | transloco"
            [body]="'astronomy.empty.body' | transloco"
          />
        } @else {
          <orbit-observation-detail
            [obs]="observation.value()!"
            (imageClicked)="onImageClicked()"
          />
        }
      </orbit-stack>
    </orbit-container>

    <orbit-detail-drawer [content]="openDetail()" source="astronomy" (closed)="openDetail.set(null)" />
  `,
  styles: [
    `
      .orbit-astronomy__intro {
        max-width: 60ch;
        font-size: var(--font-size-sm);
        color: var(--color-text-secondary);
        line-height: var(--line-height-relaxed);
        margin: 0;
      }
    `,
  ],
})
export class AstronomyPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly transloco = inject(TranslocoService);
  private readonly getToday = inject(GetTodayAstronomicalObservation);
  private readonly getByDate = inject(GetAstronomicalObservationByDate);
  private readonly analytics = inject(ANALYTICS_PORT);

  protected readonly today = CalendarDate.today();

  protected readonly dateParam = toSignal(
    this.route.paramMap.pipe(map((p) => p.get('date'))),
    { initialValue: null },
  );

  protected readonly currentDate = computed(() => {
    const raw = this.dateParam();
    if (!raw) return this.today;
    try {
      return CalendarDate.fromString(raw);
    } catch {
      return this.today;
    }
  });

  protected readonly observation = resource({
    params: () => this.currentDate().value,
    loader: ({ params }) => {
      const date = CalendarDate.fromString(params);
      if (date.value === this.today.value) {
        return this.getToday.execute();
      }
      return this.getByDate.execute(date);
    },
  });

  // No manual focus-return bookkeeping needed: native <dialog>.showModal()/close()
  // save and restore focus to whatever triggered it automatically in a real browser
  // (research.md §1) — this signal only needs to carry the content to show.
  protected readonly openDetail = signal<MediaDetail | null>(null);
  private lastTrackedDate: string | undefined;

  protected onImageClicked(): void {
    // .value() throws ResourceValueError when the resource is in error state — same guard
    // already established project-wide (SESSION-009 finding).
    if (this.observation.error()) return;
    const obs = this.observation.value();
    if (obs) {
      this.openDetail.set(observationToMediaDetail(obs));
    }
  }

  protected readonly errorMessage = computed(() => {
    const err = this.observation.error();
    if (!err) return undefined;
    if (err instanceof Error) return err.message;
    return undefined;
  });

  constructor() {
    // `/astronomy` (no date) and `/astronomy/:date` render identical content when
    // `:date` is today — duplicate content for search engines without this (BR-054–057,
    // plan.md §... — never implemented until now). Canonical always points at the
    // dated URL, whichever of the two the visitor actually landed on.
    effect(() => {
      this.setCanonicalUrl(`/astronomy/${this.currentDate().value}`);
    });

    effect(() => {
      if (this.observation.isLoading()) return;

      // .value() throws ResourceValueError when resource is in error state
      const obs = this.observation.error() ? undefined : this.observation.value();

      if (obs) {
        const title = `ORBIT — ${obs.title}`;
        const description = obs.explanation.slice(0, 160);
        this.titleService.setTitle(title);
        this.metaService.updateTag({ name: 'description', content: description });
        this.metaService.updateTag({ property: 'og:title', content: title });
        this.metaService.updateTag({ property: 'og:description', content: description });
        this.metaService.updateTag({ property: 'og:image', content: obs.media.url });
        this.metaService.updateTag({ property: 'og:type', content: 'article' });

        // Dedupe guard — this effect reruns on every observation.* signal change, but a
        // given successfully-loaded date should only ever count once as "viewed".
        if (this.lastTrackedDate !== obs.date.value) {
          this.lastTrackedDate = obs.date.value;
          this.analytics.track({
            name: 'observation_viewed',
            isHistorical: obs.date.value !== this.today.value,
          });
        }
      } else {
        const defaultTitle = this.transloco.translate('astronomy.page.title.default');
        const defaultDesc = this.transloco.translate('astronomy.page.description.default');
        this.titleService.setTitle(defaultTitle);
        this.metaService.updateTag({ name: 'description', content: defaultDesc });
      }
    });
  }

  private setCanonicalUrl(path: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', path);
  }

  protected onNavigate(date: CalendarDate): void {
    if (date.value === this.today.value) {
      this.router.navigate(['/astronomy']);
    } else {
      this.router.navigate(['/astronomy', date.value]);
    }
  }
}
