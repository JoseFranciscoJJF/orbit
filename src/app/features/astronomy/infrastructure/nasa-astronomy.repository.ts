import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfig } from '../../../core/config/app-config';
import { AstronomyRepository } from '../domain/astronomy.repository';
import { AstronomicalObservation } from '../domain/astronomical-observation';
import { CalendarDate } from '../../../shared/domain/calendar-date';
import { ApodResponseDto } from './dto/apod-response.dto';
import { mapApodToObservation } from './mappers/apod.mapper';

@Injectable()
export class NasaAstronomyRepository implements AstronomyRepository {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfig);

  async getToday(): Promise<AstronomicalObservation> {
    const dto = await firstValueFrom(
      this.http.get<ApodResponseDto>(`${this.config.orbitApiBaseUrl}/apod`),
    );
    return mapApodToObservation(dto);
  }

  async getByDate(date: CalendarDate): Promise<AstronomicalObservation | null> {
    try {
      const dto = await firstValueFrom(
        this.http.get<ApodResponseDto>(`${this.config.orbitApiBaseUrl}/apod`, {
          params: { date: date.toString() },
        }),
      );
      return mapApodToObservation(dto);
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 404) return null;
      throw err;
    }
  }
}
