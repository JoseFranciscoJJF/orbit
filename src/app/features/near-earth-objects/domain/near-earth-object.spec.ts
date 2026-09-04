import { NearEarthObject } from './near-earth-object';
import { CalendarDate } from '../../../shared/domain/calendar-date';

const approach = {
  date: CalendarDate.fromString('2026-10-01'),
  relativeVelocity: { kmPerSecond: 15.3 },
  missDistance: { km: 3_000_000, lunar: 7.8 },
  orbitingBody: 'Earth',
};

const baseParams = {
  id: '2021277',
  name: '21277 (1996 TO5)',
  estimatedDiameter: { minKm: 0.5, maxKm: 1.2 },
  absoluteMagnitude: 18.0,
  hazardAssessment: { isPotentiallyHazardous: false, isSentryObject: false },
  closeApproaches: [approach],
};

describe('NearEarthObject invariants', () => {
  it('creates a valid NEO', () => {
    const neo = NearEarthObject.create(baseParams);
    expect(neo.id).toBe('2021277');
  });

  it('rejects diameter min > max', () => {
    expect(() =>
      NearEarthObject.create({ ...baseParams, estimatedDiameter: { minKm: 2.0, maxKm: 1.0 } }),
    ).toThrow('diameter min');
  });

  it('rejects zero miss distance', () => {
    expect(() =>
      NearEarthObject.create({
        ...baseParams,
        closeApproaches: [{ ...approach, missDistance: { km: 0, lunar: 0 } }],
      }),
    ).toThrow('missDistance must be positive');
  });

  it('BR-101: stores isPotentiallyHazardous from source — never overrides', () => {
    const hazardous = NearEarthObject.create({
      ...baseParams,
      hazardAssessment: { isPotentiallyHazardous: true, isSentryObject: false },
    });
    expect(hazardous.hazardAssessment.isPotentiallyHazardous).toBe(true);

    // Even with a very close approach and large size, false stays false
    const safeButLarge = NearEarthObject.create({
      ...baseParams,
      estimatedDiameter: { minKm: 10, maxKm: 20 },
      closeApproaches: [{ ...approach, missDistance: { km: 50_000, lunar: 0.13 } }],
      hazardAssessment: { isPotentiallyHazardous: false, isSentryObject: false },
    });
    expect(safeButLarge.hazardAssessment.isPotentiallyHazardous).toBe(false);
  });
});
