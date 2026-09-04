import { NearEarthObject } from '../../domain/near-earth-object';
import { CalendarDate } from '../../../../shared/domain/calendar-date';
import { NeoObjectDto } from '../dto/neo-response.dto';

export function mapNeoObjectToNearEarthObject(dto: NeoObjectDto): NearEarthObject {
  return NearEarthObject.create({
    id: dto.id,
    name: dto.name,
    estimatedDiameter: {
      minKm: dto.estimated_diameter.kilometers.estimated_diameter_min,
      maxKm: dto.estimated_diameter.kilometers.estimated_diameter_max,
    },
    absoluteMagnitude: dto.absolute_magnitude_h,
    hazardAssessment: {
      // BR-101: only from source — never inferred from size/distance
      isPotentiallyHazardous: dto.is_potentially_hazardous_asteroid,
      isSentryObject: dto.is_sentry_object,
    },
    closeApproaches: dto.close_approach_data.map(ca => ({
      date: CalendarDate.fromString(ca.close_approach_date),
      relativeVelocity: { kmPerSecond: parseFloat(ca.relative_velocity.kilometers_per_second) },
      missDistance: {
        km: parseFloat(ca.miss_distance.kilometers),
        lunar: parseFloat(ca.miss_distance.lunar),
      },
      orbitingBody: ca.orbiting_body,
    })),
  });
}
