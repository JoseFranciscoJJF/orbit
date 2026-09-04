import { InjectionToken } from '@angular/core';
import { CalendarDate } from '../../../shared/domain/calendar-date';
import { AstronomicalObservation } from './astronomical-observation';

export interface AstronomyRepository {
  getToday(): Promise<AstronomicalObservation>;
  getByDate(date: CalendarDate): Promise<AstronomicalObservation | null>;
}

export const ASTRONOMY_REPOSITORY = new InjectionToken<AstronomyRepository>('AstronomyRepository');
