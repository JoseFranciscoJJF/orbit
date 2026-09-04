import { Injectable, inject } from '@angular/core';
import { CalendarDate } from '../../../shared/domain/calendar-date';
import { NEO_REPOSITORY } from '../domain/neo.repository';
import { NearEarthObject } from '../domain/near-earth-object';

const MAX_RANGE_DAYS = 7; // NASA API hard limit

export class InvalidDateRangeError extends Error {
  readonly code = 'INVALID_DATE_RANGE';

  constructor() {
    super(`NEO search range cannot exceed ${MAX_RANGE_DAYS} days (NASA API limit)`);
    this.name = 'InvalidDateRangeError';
  }
}

@Injectable({ providedIn: 'root' })
export class SearchNearEarthObjects {
  private readonly repository = inject(NEO_REPOSITORY);

  async execute(start: CalendarDate, end: CalendarDate): Promise<NearEarthObject[]> {
    if (start.daysDiff(end) > MAX_RANGE_DAYS) {
      throw new InvalidDateRangeError();
    }
    return this.repository.search(start, end);
  }
}
