import { Injectable, inject } from '@angular/core';
import { CalendarDate } from '../../../shared/domain/calendar-date';
import { ASTRONOMY_REPOSITORY } from '../domain/astronomy.repository';
import { AstronomicalObservation } from '../domain/astronomical-observation';

const APOD_LAUNCH = CalendarDate.fromString('1995-06-16');

@Injectable({ providedIn: 'root' })
export class GetAstronomicalObservationByDate {
  private readonly repository = inject(ASTRONOMY_REPOSITORY);

  async execute(date: CalendarDate): Promise<AstronomicalObservation | null> {
    // Invalid dates are empty state, not errors (BR-025)
    if (date.isFuture()) return null;
    if (date.isBefore(APOD_LAUNCH)) return null;
    return this.repository.getByDate(date);
  }
}
