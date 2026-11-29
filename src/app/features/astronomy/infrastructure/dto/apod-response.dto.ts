// ORBIT API APOD response shape (mirrors NASA APOD for v1)
export interface ApodResponseDto {
  date: string;
  title: string;
  explanation: string;
  url: string;
  hdurl?: string;
  media_type: 'image' | 'video';
  copyright?: string;
  source_url: string;
}
