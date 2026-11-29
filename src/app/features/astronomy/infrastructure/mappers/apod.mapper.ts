import { AstronomicalObservation } from '../../domain/astronomical-observation';
import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { Instant } from '../../../../shared/domain/instant';
import { ApodResponseDto } from '../dto/apod-response.dto';

// NASA's APOD explanation field sometimes has "Tomorrow's picture: ..." boilerplate glued
// directly onto the real sentence with no separating space, plus trailing tabs/whitespace
// (caught live during the UI/UX audit, spec.md "Audit method & evidence"). FR-005.
//
// Also strips the migration-period announcement NASA inserted mid-sentence into some
// entries while moving APOD from apod.nasa.gov to science.nasa.gov (found live migrating
// the Worker's provider adapter off the old, now-retired endpoint, 2026-11-28) — a fixed,
// recognizable operational notice, not scientific content, same category as "Tomorrow's
// picture".
export function sanitizeExplanation(text: string): string {
  return text
    .replace(/\s*APOD'?s main NASA site is moving\s*:?\s*From apod\.nasa\.gov to science\.nasa\.gov\/apod\s*/i, ' ')
    .replace(/\s*Tomorrow'?s picture:.*$/is, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mapApodToObservation(dto: ApodResponseDto): AstronomicalObservation {
  return AstronomicalObservation.create({
    date: CalendarDate.fromString(dto.date),
    title: dto.title,
    explanation: sanitizeExplanation(dto.explanation),
    media: {
      type: dto.media_type,
      url: dto.url,
      hdUrl: dto.media_type === 'image' ? dto.hdurl : undefined,
    },
    source: {
      provider: 'NASA',
      retrievedAt: Instant.now(),
      copyright: dto.copyright,
      sourceUrl: dto.source_url,
    },
  });
}
