import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { AppConfig } from '../../../core/config/app-config';
import { GalleryRepository, GallerySearchResult } from '../domain/gallery.repository';
import { ImageTopicId } from '../domain/image-topic';
import { ImagesApiAssetResponseDto, ImagesApiSearchResponseDto } from './dto/images-api-response.dto';
import { mapImagesApiSearchResponse } from './mappers/images-api.mapper';

// Same SSR/browser timeout split already established for AstronomyRepository/NeoRepository.
const SSR_TIMEOUT = 7_000;
const BROWSER_TIMEOUT = 20_000;

@Injectable()
export class NasaImageLibraryRepository implements GalleryRepository {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfig);
  private readonly requestTimeout = isPlatformBrowser(inject(PLATFORM_ID))
    ? BROWSER_TIMEOUT
    : SSR_TIMEOUT;

  async searchByTopic(topic: ImageTopicId, page: number): Promise<GallerySearchResult> {
    const dto = await firstValueFrom(
      this.http.get<ImagesApiSearchResponseDto>(`${this.config.orbitApiBaseUrl}/images`, {
        params: { topic, page: String(page) },
      }).pipe(timeout(this.requestTimeout)),
    );
    return mapImagesApiSearchResponse(dto, topic);
  }

  async getFullImageUrl(nasaId: string): Promise<string> {
    const dto = await firstValueFrom(
      this.http.get<ImagesApiAssetResponseDto>(`${this.config.orbitApiBaseUrl}/images/${encodeURIComponent(nasaId)}/asset`)
        .pipe(timeout(this.requestTimeout)),
    );
    return dto.fullImageUrl;
  }
}
