import { TestBed } from '@angular/core/testing';
import { SearchNearEarthObjects, InvalidDateRangeError } from './search-near-earth-objects';
import { NEO_REPOSITORY } from '../domain/neo.repository';
import { CalendarDate } from '../../../shared/domain/calendar-date';

const mockRepo = {
  search: () => Promise.resolve([]),
  getById: () => Promise.resolve(null),
  getUpcomingApproaches: () => Promise.resolve([]),
};

describe('SearchNearEarthObjects', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SearchNearEarthObjects,
        { provide: NEO_REPOSITORY, useValue: mockRepo },
      ],
    });
  });

  it('accepts valid 7-day range', async () => {
    const useCase = TestBed.inject(SearchNearEarthObjects);
    const result = await useCase.execute(
      CalendarDate.fromString('2026-09-01'),
      CalendarDate.fromString('2026-09-08'),
    );
    expect(result).toEqual([]);
  });

  it('rejects range > 7 days with InvalidDateRangeError', async () => {
    const useCase = TestBed.inject(SearchNearEarthObjects);
    await expect(
      useCase.execute(
        CalendarDate.fromString('2026-09-01'),
        CalendarDate.fromString('2026-09-10'),
      ),
    ).rejects.toBeInstanceOf(InvalidDateRangeError);
  });
});
