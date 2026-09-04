import { mapNeoObjectToNearEarthObject } from './neo.mapper';
import { NeoObjectDto } from '../dto/neo-response.dto';

const apophisDto: NeoObjectDto = {
  id: '2099942',
  name: '99942 Apophis (2004 MN4)',
  absolute_magnitude_h: 19.7,
  estimated_diameter: {
    kilometers: { estimated_diameter_min: 0.310, estimated_diameter_max: 0.694 },
  },
  is_potentially_hazardous_asteroid: true,
  is_sentry_object: false,
  close_approach_data: [
    {
      close_approach_date: '2029-04-13',
      relative_velocity: { kilometers_per_second: '7.420' },
      miss_distance: { kilometers: '38013.0', lunar: '0.099' },
      orbiting_body: 'Earth',
    },
  ],
};

const safeDto: NeoObjectDto = {
  ...apophisDto,
  id: '3542519',
  name: '(2011 AK5)',
  is_potentially_hazardous_asteroid: false,
};

describe('mapNeoObjectToNearEarthObject — scientific regression suite (BR-095)', () => {
  it('maps id and name correctly', () => {
    const neo = mapNeoObjectToNearEarthObject(apophisDto);
    expect(neo.id).toBe('2099942');
    expect(neo.name).toBe('99942 Apophis (2004 MN4)');
  });

  it('normalises diameter to km', () => {
    const neo = mapNeoObjectToNearEarthObject(apophisDto);
    expect(neo.estimatedDiameter.minKm).toBeCloseTo(0.310);
    expect(neo.estimatedDiameter.maxKm).toBeCloseTo(0.694);
  });

  it('BR-101: isPotentiallyHazardous from source — true stays true', () => {
    const neo = mapNeoObjectToNearEarthObject(apophisDto);
    expect(neo.hazardAssessment.isPotentiallyHazardous).toBe(true);
  });

  it('BR-101: isPotentiallyHazardous from source — false stays false even with close approach', () => {
    const neo = mapNeoObjectToNearEarthObject(safeDto);
    expect(neo.hazardAssessment.isPotentiallyHazardous).toBe(false);
  });

  it('parses velocity and distance as numbers (not strings)', () => {
    const neo = mapNeoObjectToNearEarthObject(apophisDto);
    const approach = neo.closeApproaches[0];
    expect(typeof approach.relativeVelocity.kmPerSecond).toBe('number');
    expect(approach.relativeVelocity.kmPerSecond).toBeCloseTo(7.42);
    expect(approach.missDistance.km).toBeCloseTo(38013.0);
    expect(approach.missDistance.lunar).toBeCloseTo(0.099);
  });

  it('maps close approach date as CalendarDate', () => {
    const neo = mapNeoObjectToNearEarthObject(apophisDto);
    expect(neo.closeApproaches[0].date.toString()).toBe('2029-04-13');
  });
});
