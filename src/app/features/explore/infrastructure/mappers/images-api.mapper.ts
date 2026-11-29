import { ImageTopic, ImageTopicId, IMAGE_TOPICS } from '../../domain/image-topic';
import { DiscoveredImage } from '../../domain/discovered-image';
import { GallerySearchResult } from '../../domain/gallery.repository';
import { ImagesApiItemDto, ImagesApiSearchResponseDto } from '../dto/images-api-response.dto';

function findTopic(topicId: ImageTopicId): ImageTopic | undefined {
  return IMAGE_TOPICS.find((t) => t.id === topicId);
}

export function mapImagesApiItemToDiscoveredImage(dto: ImagesApiItemDto, topicId: ImageTopicId): DiscoveredImage {
  // Never fabricate a title (BR-004/BR-021) — fall back to the topic's own label key when
  // the provider gives none, same "absent is valid" principle already applied to
  // ScientificSource.copyright.
  const title = dto.title.trim() || findTopic(topicId)?.labelKey || topicId;
  return {
    nasaId: dto.nasaId,
    topicId,
    thumbnailUrl: dto.thumbnailUrl,
    title,
    explanation: dto.description,
    sourceUrl: dto.sourceUrl,
  };
}

export function mapImagesApiSearchResponse(dto: ImagesApiSearchResponseDto, topicId: ImageTopicId): GallerySearchResult {
  return {
    items: dto.items.map((item) => mapImagesApiItemToDiscoveredImage(item, topicId)),
    hasMore: dto.hasMore,
  };
}
