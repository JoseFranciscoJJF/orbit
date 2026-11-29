export interface ImagesApiItemDto {
  nasaId: string;
  title: string;
  description: string | undefined;
  thumbnailUrl: string;
  sourceUrl: string;
}

export interface ImagesApiSearchResponseDto {
  items: ImagesApiItemDto[];
  hasMore: boolean;
}

export interface ImagesApiAssetResponseDto {
  fullImageUrl: string;
}
