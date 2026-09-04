import { Diameter } from './neo-value-objects';
import { HazardAssessment } from './hazard-assessment';
import { CloseApproach } from './close-approach';

export class NearEarthObject {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly estimatedDiameter: Diameter,
    readonly absoluteMagnitude: number,
    readonly hazardAssessment: HazardAssessment,
    readonly closeApproaches: readonly CloseApproach[],
  ) {}

  static create(params: {
    id: string;
    name: string;
    estimatedDiameter: Diameter;
    absoluteMagnitude: number;
    hazardAssessment: HazardAssessment;
    closeApproaches: readonly CloseApproach[];
  }): NearEarthObject {
    if (params.estimatedDiameter.minKm > params.estimatedDiameter.maxKm) {
      throw new Error(
        `NearEarthObject diameter min (${params.estimatedDiameter.minKm}) cannot exceed max (${params.estimatedDiameter.maxKm})`,
      );
    }
    for (const approach of params.closeApproaches) {
      if (approach.missDistance.km <= 0 || approach.missDistance.lunar <= 0) {
        throw new Error('CloseApproach missDistance must be positive');
      }
    }
    return new NearEarthObject(
      params.id,
      params.name,
      params.estimatedDiameter,
      params.absoluteMagnitude,
      params.hazardAssessment,
      params.closeApproaches,
    );
  }
}
