import { Injectable, inject } from '@angular/core';
import { GALLERY_REPOSITORY, GallerySearchResult } from '../domain/gallery.repository';
import { ImageTopicId } from '../domain/image-topic';

@Injectable({ providedIn: 'root' })
export class SearchDiscoveredImagesByTopic {
  private readonly repository = inject(GALLERY_REPOSITORY);

  async execute(topic: ImageTopicId, page: number): Promise<GallerySearchResult> {
    return this.repository.searchByTopic(topic, page);
  }
}
