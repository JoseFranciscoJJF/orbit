import { CalendarDate } from '../../../shared/domain/calendar-date';
import { Velocity, Distance } from './neo-value-objects';

export interface CloseApproach {
  readonly date: CalendarDate;
  readonly relativeVelocity: Velocity;
  readonly missDistance: Distance;
  readonly orbitingBody: string;
}
