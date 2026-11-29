import { DiscoveredImage } from '../../domain/discovered-image';
import { MediaDetail } from '../../../../shared/domain/media-detail';

// Always 'credited', never 'public-domain' — DiscoveredImage carries no copyright field by
// design (research.md §5); reliable public-domain status can't be asserted per image from
// this source, so the cautious gate applies uniformly.
export function discoveredImageToMediaDetail(image: DiscoveredImage, fullImageUrl: string): MediaDetail {
  return {
    imageUrl: fullImageUrl,
    title: image.title,
    explanation: image.explanation,
    credit: { kind: 'credited', sourceUrl: image.sourceUrl },
    creditLabel: undefined,
  };
}
