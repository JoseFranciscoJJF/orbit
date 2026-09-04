import { mapApodToObservation } from './apod.mapper';
import { ApodResponseDto } from '../dto/apod-response.dto';

const imageDto: ApodResponseDto = {
  date: '2026-08-12',
  title: 'Solar Eclipse',
  explanation: 'A total solar eclipse was observed across the Americas.',
  url: 'https://apod.nasa.gov/apod/image/2608/eclipse.jpg',
  hdurl: 'https://apod.nasa.gov/apod/image/2608/eclipse_hd.jpg',
  media_type: 'image',
  copyright: 'Jane Photographer',
};

const videoDto: ApodResponseDto = {
  date: '2026-08-10',
  title: 'Perseid Meteor Shower',
  explanation: 'Annual meteor shower seen from dark sky sites worldwide.',
  url: 'https://www.youtube.com/embed/abc123',
  media_type: 'video',
};

describe('mapApodToObservation — scientific regression suite (BR-095)', () => {
  it('maps image APOD with title, explanation, url, hdUrl', () => {
    const obs = mapApodToObservation(imageDto);
    expect(obs.title).toBe('Solar Eclipse');
    expect(obs.media.type).toBe('image');
    expect(obs.media.url).toBe(imageDto.url);
    expect(obs.media.hdUrl).toBe(imageDto.hdurl);
    expect(obs.source.copyright).toBe('Jane Photographer');
  });

  it('maps video APOD without hdUrl (BR-043)', () => {
    const obs = mapApodToObservation(videoDto);
    expect(obs.media.type).toBe('video');
    expect(obs.media.hdUrl).toBeUndefined();
  });

  it('preserves absent copyright as undefined — never invents (BR-004, BR-021)', () => {
    const obs = mapApodToObservation(videoDto);
    expect(obs.source.copyright).toBeUndefined();
  });

  it('sets retrievedAt as ISO timestamp (BR-012)', () => {
    const obs = mapApodToObservation(imageDto);
    expect(obs.source.retrievedAt.toString()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });

  it('provider is always NASA', () => {
    const obs = mapApodToObservation(imageDto);
    expect(obs.source.provider).toBe('NASA');
  });
});
