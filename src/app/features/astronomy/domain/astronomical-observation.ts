import { CalendarDate } from '../../../shared/domain/calendar-date';
import { ObservationMedia } from './observation-media';
import { ScientificSource } from './scientific-source';

const APOD_LAUNCH = CalendarDate.fromString('1995-06-16');

export class AstronomicalObservation {
  private constructor(
    readonly date: CalendarDate,
    readonly title: string,
    readonly explanation: string,
    readonly media: ObservationMedia,
    readonly source: ScientificSource,
  ) {}

  static create(params: {
    date: CalendarDate;
    title: string;
    explanation: string;
    media: ObservationMedia;
    source: ScientificSource;
  }): AstronomicalObservation {
    if (params.date.isFuture()) {
      throw new Error(`AstronomicalObservation date cannot be in the future: ${params.date}`);
    }
    if (params.date.isBefore(APOD_LAUNCH)) {
      throw new Error(`AstronomicalObservation date before APOD launch (1995-06-16): ${params.date}`);
    }
    if (!params.explanation.trim()) {
      throw new Error('AstronomicalObservation explanation cannot be empty');
    }
    if (params.media.type === 'video' && params.media.hdUrl !== undefined) {
      throw new Error('ObservationMedia of type video cannot have hdUrl (BR-043)');
    }
    return new AstronomicalObservation(
      params.date,
      params.title,
      params.explanation,
      params.media,
      params.source,
    );
  }
}
