import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { AppConfig } from '../../../core/config/app-config';
import { AstronomyRepository } from '../domain/astronomy.repository';
import { AstronomicalObservation } from '../domain/astronomical-observation';
import { CalendarDate } from '../../../shared/domain/calendar-date';
import { ApodResponseDto } from './dto/apod-response.dto';
import { mapApodToObservation } from './mappers/apod.mapper';

// SSR must resolve before Angular's 9s stabilisation limit; browser can wait longer.
const SSR_TIMEOUT = 7_000;
const BROWSER_TIMEOUT = 20_000;

@Injectable()
export class NasaAstronomyRepository implements AstronomyRepository {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfig);
  private readonly requestTimeout = isPlatformBrowser(inject(PLATFORM_ID))
    ? BROWSER_TIMEOUT
    : SSR_TIMEOUT;

  async getToday(): Promise<AstronomicalObservation> {
    const dto = await firstValueFrom(
      this.http.get<ApodResponseDto>(`${this.config.orbitApiBaseUrl}/apod`)
        .pipe(timeout(this.requestTimeout)),
    );
    return mapApodToObservation(dto);
  }

  async getByDate(date: CalendarDate): Promise<AstronomicalObservation | null> {
    try {
      const dto = await firstValueFrom(
        this.http.get<ApodResponseDto>(`${this.config.orbitApiBaseUrl}/apod`, {
          params: { date: date.toString() },
        }).pipe(timeout(this.requestTimeout)),
      );
      return mapApodToObservation(dto);
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 404) return null;
      throw err;
    }
  }
}
