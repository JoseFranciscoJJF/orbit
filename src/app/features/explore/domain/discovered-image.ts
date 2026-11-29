import { ImageTopicId } from './image-topic';

// Deliberately has no copyright/credit field — reliable public-domain status cannot be
// asserted per image from the NASA Image Library, so every DiscoveredImage is always
// treated as credited (research.md §5, data-model.md).
export interface DiscoveredImage {
  readonly nasaId: string;
  readonly topicId: ImageTopicId;
  readonly thumbnailUrl: string;
  readonly title: string;
  readonly explanation: string | undefined;
  readonly sourceUrl: string;
}
