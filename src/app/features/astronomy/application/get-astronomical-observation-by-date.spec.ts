import { TestBed } from '@angular/core/testing';
import { GetAstronomicalObservationByDate } from './get-astronomical-observation-by-date';
import { ASTRONOMY_REPOSITORY } from '../domain/astronomy.repository';
import { AstronomicalObservation } from '../domain/astronomical-observation';
import { CalendarDate } from '../../../shared/domain/calendar-date';
import { Instant } from '../../../shared/domain/instant';

const mockObs = AstronomicalObservation.create({
  date: CalendarDate.fromString('2026-08-12'),
  title: 'Historical Observation',
  explanation: 'A historical observation.',
  media: { type: 'image', url: 'https://example.com/img.jpg' },
  source: { provider: 'NASA', retrievedAt: Instant.now() },
});

const mockRepo = {
  getToday: () => Promise.resolve(mockObs),
  getByDate: (date: CalendarDate) =>
    date.toString() === '2026-08-12' ? Promise.resolve(mockObs) : Promise.resolve(null),
};

describe('GetAstronomicalObservationByDate', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        GetAstronomicalObservationByDate,
        { provide: ASTRONOMY_REPOSITORY, useValue: mockRepo },
      ],
    });
  });

  it('returns observation for valid past date', async () => {
    const useCase = TestBed.inject(GetAstronomicalObservationByDate);
    const result = await useCase.execute(CalendarDate.fromString('2026-08-12'));
    expect(result?.title).toBe('Historical Observation');
  });

  it('returns null for future date (BR-025 — empty, not error)', async () => {
    const useCase = TestBed.inject(GetAstronomicalObservationByDate);
    const result = await useCase.execute(CalendarDate.fromString('2099-01-01'));
    expect(result).toBeNull();
  });

  it('returns null for date before APOD launch', async () => {
    const useCase = TestBed.inject(GetAstronomicalObservationByDate);
    const result = await useCase.execute(CalendarDate.fromString('1995-06-15'));
    expect(result).toBeNull();
  });
});
