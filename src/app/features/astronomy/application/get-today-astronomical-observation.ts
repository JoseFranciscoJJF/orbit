import { Injectable, inject } from '@angular/core';
import { ASTRONOMY_REPOSITORY } from '../domain/astronomy.repository';
import { AstronomicalObservation } from '../domain/astronomical-observation';

@Injectable({ providedIn: 'root' })
export class GetTodayAstronomicalObservation {
  private readonly repository = inject(ASTRONOMY_REPOSITORY);

  execute(): Promise<AstronomicalObservation> {
    return this.repository.getToday();
  }
}
