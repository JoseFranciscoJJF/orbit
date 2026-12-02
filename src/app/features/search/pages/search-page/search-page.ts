import { ChangeDetectionStrategy, Component, computed, effect, inject, resource, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Title, Meta } from '@angular/platform-browser';
import { map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { Container } from '../../../../shared/ui/container/container';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import { DetailDrawer } from '../../../../shared/ui/detail-drawer/detail-drawer';
import { MediaDetail } from '../../../../shared/domain/media-detail';
import { GetAstronomicalObservationByDate } from '../../../astronomy/application/get-astronomical-observation-by-date';
import { observationToMediaDetail } from '../../../astronomy/ui/observation-detail/observation-to-media-detail';
import { ANALYTICS_PORT } from '../../../../core/analytics/analytics.port';

@Component({
  selector: 'orbit-search-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoPipe, Container, RouterLink, DatePipe, Skeleton, DetailDrawer],
  templateUrl: './search-page.html',
  styleUrl: './search-page.scss',
})
export class SearchPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly transloco = inject(TranslocoService);
  private readonly getByDate = inject(GetAstronomicalObservationByDate);
  private readonly analytics = inject(ANALYTICS_PORT);

  protected readonly minDate = '1995-06-16';
  protected readonly maxDate = CalendarDate.today().value;

  private readonly qParam = toSignal(
    this.route.queryParamMap.pipe(map(p => p.get('q'))),
    { initialValue: null },
  );

  protected readonly searchDate = computed(() => {
    const raw = this.qParam();
    if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
    try {
      CalendarDate.fromString(raw);
      return raw;
    } catch {
      return null;
    }
  });

  // PT-formatted live read-out next to the native date input — the native widget's own
  // chrome follows browser/OS locale regardless of `lang`, confirmed during implementation
  // (research.md §7 Correction); this is the part of the date the user actually reads.
  protected readonly pendingDate = signal<string | null>(null);
  protected readonly pendingDateValue = computed(() => this.pendingDate() ?? this.searchDate() ?? this.maxDate);

  protected readonly weekStart = computed(() => {
    const raw = this.searchDate();
    if (!raw) return null;
    const d = new Date(raw + 'T00:00:00Z');
    const dayOfWeek = d.getUTCDay();
    const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    return CalendarDate.fromString(raw).addDays(daysToMonday);
  });

  // Real data for the Astronomy result (FR-014) — before this, Search rendered zero live
  // data, just static link cards (found during /speckit-plan while reading the real code).
  protected readonly observation = resource({
    params: () => this.searchDate() ?? undefined,
    loader: ({ params }) => this.getByDate.execute(CalendarDate.fromString(params)),
  });

  protected readonly openDetail = signal<MediaDetail | null>(null);

  constructor() {
    effect(() => {
      const title = this.transloco.translate('search.page.title');
      const description = this.transloco.translate('search.page.description');
      this.titleService.setTitle(title);
      this.metaService.updateTag({ name: 'description', content: description });
      this.metaService.updateTag({ property: 'og:title', content: title });
      this.metaService.updateTag({ property: 'og:description', content: description });
    });
  }

  protected onSearch(value: string): void {
    if (!value) return;
    this.analytics.track({ name: 'search_performed' });
    this.router.navigate(['/search'], { queryParams: { q: value } });
  }

  protected onImageOpened(): void {
    // .value() throws ResourceValueError when the resource is in error state — same guard
    // already established project-wide (SESSION-009 finding).
    if (this.observation.error()) return;
    const obs = this.observation.value();
    if (obs) {
      this.openDetail.set(observationToMediaDetail(obs));
    }
  }
}
