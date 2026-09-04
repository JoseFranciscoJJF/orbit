export type MediaType = 'image' | 'video';

export interface ObservationMedia {
  readonly type: MediaType;
  readonly url: string;
  readonly hdUrl?: string; // absent for video (BR-043)
}
