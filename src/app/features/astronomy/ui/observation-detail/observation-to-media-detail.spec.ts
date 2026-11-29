import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { Instant } from '../../../../shared/domain/instant';
import { AstronomicalObservation } from '../../domain/astronomical-observation';
import { observationToMediaDetail } from './observation-to-media-detail';

function makeObservation(copyright: string | undefined): AstronomicalObservation {
  return AstronomicalObservation.create({
    date: CalendarDate.fromString('2026-01-01'),
    title: 'Test title',
    explanation: 'Test explanation',
    media: { type: 'image', url: 'https://example.com/img.jpg', hdUrl: 'https://example.com/img-hd.jpg' },
    source: { provider: 'NASA', retrievedAt: Instant.now(), copyright },
  });
}

describe('observationToMediaDetail', () => {
  it('maps an observation with absent copyright to public-domain, no creditLabel', () => {
    const detail = observationToMediaDetail(makeObservation(undefined));
    expect(detail.credit).toEqual({ kind: 'public-domain' });
    expect(detail.creditLabel).toBeUndefined();
  });

  it('maps an observation with empty-string copyright to public-domain, no creditLabel', () => {
    const detail = observationToMediaDetail(makeObservation(''));
    expect(detail.credit).toEqual({ kind: 'public-domain' });
    expect(detail.creditLabel).toBeUndefined();
  });

  it('maps an observation with a named copyright holder to credited, with that name as creditLabel', () => {
    const detail = observationToMediaDetail(makeObservation('Jane Smith'));
    expect(detail.credit.kind).toBe('credited');
    expect(detail.creditLabel).toBe('Jane Smith');
  });

  it('resolves a present-but-whitespace-only copyright value to credited (cautious, FR-007 edge case), with no creditLabel text to show', () => {
    const detail = observationToMediaDetail(makeObservation('   '));
    expect(detail.credit.kind).toBe('credited');
    expect(detail.creditLabel).toBeUndefined();
  });

  it('prefers hdUrl for imageUrl when available', () => {
    const detail = observationToMediaDetail(makeObservation(undefined));
    expect(detail.imageUrl).toBe('https://example.com/img-hd.jpg');
  });
});
