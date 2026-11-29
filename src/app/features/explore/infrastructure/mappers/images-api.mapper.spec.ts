import { mapImagesApiItemToDiscoveredImage, mapImagesApiSearchResponse } from './images-api.mapper';
import { ImagesApiItemDto, ImagesApiSearchResponseDto } from '../dto/images-api-response.dto';

function makeItem(overrides: Partial<ImagesApiItemDto> = {}): ImagesApiItemDto {
  return {
    nasaId: 'as11-37-5505',
    title: 'Shadow of the Apollo 11 Lunar module',
    description: 'A real description',
    thumbnailUrl: 'https://example.com/thumb.jpg',
    sourceUrl: 'https://images.nasa.gov/details/as11-37-5505',
    ...overrides,
  };
}

describe('images-api.mapper', () => {
  it('maps a real item to a DiscoveredImage with the given topic', () => {
    const result = mapImagesApiItemToDiscoveredImage(makeItem(), 'moon');
    expect(result.nasaId).toBe('as11-37-5505');
    expect(result.topicId).toBe('moon');
    expect(result.title).toBe('Shadow of the Apollo 11 Lunar module');
  });

  it('falls back to the topic label when title is empty, never fabricating one', () => {
    const result = mapImagesApiItemToDiscoveredImage(makeItem({ title: '' }), 'mars');
    expect(result.title).toBe('explore.topic.mars');
  });

  it('never carries a copyright-like field (research.md §5 invariant)', () => {
    const result = mapImagesApiItemToDiscoveredImage(makeItem(), 'moon');
    expect('copyright' in result).toBe(false);
  });

  it('maps a full search response, preserving hasMore', () => {
    const dto: ImagesApiSearchResponseDto = { items: [makeItem()], hasMore: true };
    const result = mapImagesApiSearchResponse(dto, 'sun');
    expect(result.hasMore).toBe(true);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].topicId).toBe('sun');
  });
});
