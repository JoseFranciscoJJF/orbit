import { Injectable, inject } from '@angular/core';
import { NEO_REPOSITORY } from '../domain/neo.repository';
import { NearEarthObject } from '../domain/near-earth-object';

@Injectable({ providedIn: 'root' })
export class GetNearEarthObjectById {
  private readonly repository = inject(NEO_REPOSITORY);

  execute(id: string): Promise<NearEarthObject | null> {
    return this.repository.getById(id);
  }
}
