import { AstronomicalObservation } from './astronomical-observation';
import { CalendarDate } from '../../../shared/domain/calendar-date';
import { Instant } from '../../../shared/domain/instant';

const source = {
  provider: 'NASA' as const,
  retrievedAt: Instant.fromString('2026-09-04T10:00:00.000Z'),
};

const baseParams = {
  date: CalendarDate.fromString('2026-08-12'),
  title: 'Solar Eclipse',
  explanation: 'A total solar eclipse was observed.',
  media: { type: 'image' as const, url: 'https://apod.nasa.gov/img.jpg', hdUrl: 'https://apod.nasa.gov/img_hd.jpg' },
  source,
};

describe('AstronomicalObservation invariants', () => {
  it('creates a valid image observation', () => {
    const obs = AstronomicalObservation.create(baseParams);
    expect(obs.title).toBe('Solar Eclipse');
    expect(obs.media.hdUrl).toBeDefined();
  });

  it('rejects future dates', () => {
    expect(() =>
      AstronomicalObservation.create({ ...baseParams, date: CalendarDate.fromString('2099-01-01') }),
    ).toThrow('cannot be in the future');
  });

  it('rejects dates before APOD launch (1995-06-16)', () => {
    expect(() =>
      AstronomicalObservation.create({ ...baseParams, date: CalendarDate.fromString('1995-06-15') }),
    ).toThrow('before APOD launch');
  });

  it('rejects empty explanation', () => {
    expect(() =>
      AstronomicalObservation.create({ ...baseParams, explanation: '   ' }),
    ).toThrow('explanation cannot be empty');
  });

  it('rejects video with hdUrl (BR-043)', () => {
    expect(() =>
      AstronomicalObservation.create({
        ...baseParams,
        media: { type: 'video', url: 'https://youtube.com/xyz', hdUrl: 'https://example.com/hd.jpg' },
      }),
    ).toThrow('video cannot have hdUrl');
  });

  it('allows video without hdUrl', () => {
    const obs = AstronomicalObservation.create({
      ...baseParams,
      media: { type: 'video', url: 'https://youtube.com/xyz' },
    });
    expect(obs.media.type).toBe('video');
    expect(obs.media.hdUrl).toBeUndefined();
  });

  it('allows absent copyright — never invented (BR-004, BR-021)', () => {
    const obs = AstronomicalObservation.create({ ...baseParams, source: { ...source, copyright: undefined } });
    expect(obs.source.copyright).toBeUndefined();
  });
});
