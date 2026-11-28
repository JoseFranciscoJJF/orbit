import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Title, Meta } from '@angular/platform-browser';
import { map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { Container } from '../../../../shared/ui/container/container';

@Component({
  selector: 'orbit-search-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoPipe, Container, RouterLink, DatePipe],
  templateUrl: './search-page.html',
  styleUrl: './search-page.scss',
})
export class SearchPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly transloco = inject(TranslocoService);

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
    this.router.navigate(['/search'], { queryParams: { q: value } });
  }
}
