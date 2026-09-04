import { InjectionToken } from '@angular/core';
import { CalendarDate } from '../../../shared/domain/calendar-date';
import { NearEarthObject } from './near-earth-object';

export interface NeoRepository {
  search(start: CalendarDate, end: CalendarDate): Promise<NearEarthObject[]>;
  getById(id: string): Promise<NearEarthObject | null>;
  getUpcomingApproaches(start: CalendarDate, end: CalendarDate): Promise<NearEarthObject[]>;
}

export const NEO_REPOSITORY = new InjectionToken<NeoRepository>('NeoRepository');
