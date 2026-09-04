import { Injectable, inject } from '@angular/core';
import { CalendarDate } from '../../../shared/domain/calendar-date';
import { NEO_REPOSITORY } from '../domain/neo.repository';
import { NearEarthObject } from '../domain/near-earth-object';

@Injectable({ providedIn: 'root' })
export class GetUpcomingCloseApproaches {
  private readonly repository = inject(NEO_REPOSITORY);

  execute(): Promise<NearEarthObject[]> {
    const start = CalendarDate.today();
    const end = start.addDays(7);
    return this.repository.getUpcomingApproaches(start, end);
  }
}
