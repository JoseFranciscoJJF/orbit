import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { AppConfig } from '../../../core/config/app-config';
import { NeoRepository } from '../domain/neo.repository';
import { NearEarthObject } from '../domain/near-earth-object';
import { CalendarDate } from '../../../shared/domain/calendar-date';
import { NeoFeedResponseDto, NeoObjectDto } from './dto/neo-response.dto';
import { mapNeoObjectToNearEarthObject } from './mappers/neo.mapper';

const SSR_TIMEOUT = 7_000;
const BROWSER_TIMEOUT = 20_000;

@Injectable()
export class NasaNeoRepository implements NeoRepository {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfig);
  private readonly requestTimeout = isPlatformBrowser(inject(PLATFORM_ID))
    ? BROWSER_TIMEOUT
    : SSR_TIMEOUT;

  async search(start: CalendarDate, end: CalendarDate): Promise<NearEarthObject[]> {
    const dto = await firstValueFrom(
      this.http.get<NeoFeedResponseDto>(`${this.config.orbitApiBaseUrl}/neo/feed`, {
        params: { start: start.toString(), end: end.toString() },
      }).pipe(timeout(this.requestTimeout)),
    );
    return this.flattenFeed(dto);
  }

  async getById(id: string): Promise<NearEarthObject | null> {
    try {
      const dto = await firstValueFrom(
        this.http.get<NeoObjectDto>(`${this.config.orbitApiBaseUrl}/neo/${encodeURIComponent(id)}`).pipe(timeout(this.requestTimeout)),
      );
      return mapNeoObjectToNearEarthObject(dto);
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 404) return null;
      throw err;
    }
  }

  async getUpcomingApproaches(start: CalendarDate, end: CalendarDate): Promise<NearEarthObject[]> {
    const dto = await firstValueFrom(
      this.http.get<NeoFeedResponseDto>(`${this.config.orbitApiBaseUrl}/neo/approaches`, {
        params: { start: start.toString(), end: end.toString() },
      }).pipe(timeout(this.requestTimeout)),
    );
    return this.flattenFeed(dto);
  }

  private flattenFeed(dto: NeoFeedResponseDto): NearEarthObject[] {
    return Object.values(dto.near_earth_objects).flat().map(mapNeoObjectToNearEarthObject);
  }
}
