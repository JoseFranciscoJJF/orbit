import { AstronomicalObservation } from '../../domain/astronomical-observation';
import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { Instant } from '../../../../shared/domain/instant';
import { ApodResponseDto } from '../dto/apod-response.dto';

export function mapApodToObservation(dto: ApodResponseDto): AstronomicalObservation {
  return AstronomicalObservation.create({
    date: CalendarDate.fromString(dto.date),
    title: dto.title,
    explanation: dto.explanation,
    media: {
      type: dto.media_type,
      url: dto.url,
      hdUrl: dto.media_type === 'image' ? dto.hdurl : undefined,
    },
    source: {
      provider: 'NASA',
      retrievedAt: Instant.now(),
      copyright: dto.copyright,
    },
  });
}
