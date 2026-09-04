import { TestBed } from '@angular/core/testing';
import { GetTodayAstronomicalObservation } from './get-today-astronomical-observation';
import { ASTRONOMY_REPOSITORY } from '../domain/astronomy.repository';
import { AstronomicalObservation } from '../domain/astronomical-observation';
import { CalendarDate } from '../../../shared/domain/calendar-date';
import { Instant } from '../../../shared/domain/instant';

const mockObs = AstronomicalObservation.create({
  date: CalendarDate.fromString('2026-09-04'),
  title: 'Test Observation',
  explanation: 'A test observation for unit testing.',
  media: { type: 'image', url: 'https://example.com/img.jpg' },
  source: { provider: 'NASA', retrievedAt: Instant.now() },
});

const mockRepo = {
  getToday: () => Promise.resolve(mockObs),
  getByDate: () => Promise.resolve(null),
};

describe('GetTodayAstronomicalObservation', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        GetTodayAstronomicalObservation,
        { provide: ASTRONOMY_REPOSITORY, useValue: mockRepo },
      ],
    });
  });

  it('returns today observation from repository', async () => {
    const useCase = TestBed.inject(GetTodayAstronomicalObservation);
    const result = await useCase.execute();
    expect(result.title).toBe('Test Observation');
  });
});
