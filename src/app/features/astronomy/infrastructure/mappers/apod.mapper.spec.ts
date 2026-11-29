import { mapApodToObservation, sanitizeExplanation } from './apod.mapper';
import { ApodResponseDto } from '../dto/apod-response.dto';

const imageDto: ApodResponseDto = {
  date: '2026-08-12',
  title: 'Solar Eclipse',
  explanation: 'A total solar eclipse was observed across the Americas.',
  url: 'https://apod.nasa.gov/apod/image/2608/eclipse.jpg',
  hdurl: 'https://apod.nasa.gov/apod/image/2608/eclipse_hd.jpg',
  media_type: 'image',
  copyright: 'Jane Photographer',
  source_url: 'https://science.nasa.gov/apod/2026/08/12/eclipse',
};

const videoDto: ApodResponseDto = {
  date: '2026-08-10',
  title: 'Perseid Meteor Shower',
  explanation: 'Annual meteor shower seen from dark sky sites worldwide.',
  url: 'https://www.youtube.com/embed/abc123',
  media_type: 'video',
  source_url: 'https://science.nasa.gov/apod/2026/08/10/perseids',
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

  // FR-006 — the article permalink used to be discarded once hdurl was promoted into the
  // media url; this confirms it now survives end-to-end for "View source/credit" to link to.
  it('preserves the article permalink as source.sourceUrl (FR-006)', () => {
    const obs = mapApodToObservation(imageDto);
    expect(obs.source.sourceUrl).toBe('https://science.nasa.gov/apod/2026/08/12/eclipse');
  });

  // FR-005 — reproduces the exact degraded payload caught live during the UI/UX audit
  // (spec.md "Audit method & evidence", 2026-11-26).
  it('strips NASA\'s trailing "Tomorrow\'s picture" boilerplate and stray tabs (FR-005)', () => {
    const raw =
      "Is this eye in the sky looking back at you?Tomorrow's picture: what's next?\t\t\t\t\t\t";
    expect(sanitizeExplanation(raw)).toBe(
      'Is this eye in the sky looking back at you?',
    );
  });

  it('leaves explanation untouched when no boilerplate is present', () => {
    expect(sanitizeExplanation(imageDto.explanation)).toBe(imageDto.explanation);
  });

  // Reproduces the exact migration-period announcement caught live while migrating the
  // Worker's APOD provider adapter off the retired api.nasa.gov endpoint (2026-11-28).
  it('strips the mid-sentence "APOD site is moving" migration announcement', () => {
    const raw =
      "Animals and people resume their lives, only briefly disturbed by the chance alignment of our Sun and Moon. APOD's main NASA site is moving : From apod.nasa.gov to science.nasa.gov/apod Tomorrow's picture: aloha";
    expect(sanitizeExplanation(raw)).toBe(
      'Animals and people resume their lives, only briefly disturbed by the chance alignment of our Sun and Moon.',
    );
  });
});
