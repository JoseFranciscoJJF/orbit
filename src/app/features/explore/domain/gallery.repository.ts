import { InjectionToken } from '@angular/core';
import { ImageTopicId } from './image-topic';
import { DiscoveredImage } from './discovered-image';

export interface GallerySearchResult {
  readonly items: DiscoveredImage[];
  readonly hasMore: boolean;
}

export interface GalleryRepository {
  searchByTopic(topic: ImageTopicId, page: number): Promise<GallerySearchResult>;
  getFullImageUrl(nasaId: string): Promise<string>;
}

export const GALLERY_REPOSITORY = new InjectionToken<GalleryRepository>('GalleryRepository');
