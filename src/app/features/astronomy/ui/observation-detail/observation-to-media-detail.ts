import { AstronomicalObservation } from '../../domain/astronomical-observation';
import { MediaDetail } from '../../../../shared/domain/media-detail';

export function observationToMediaDetail(obs: AstronomicalObservation): MediaDetail {
  const raw = obs.source.copyright;
  // Presence (not trimmed content) decides the gate — any non-empty raw value, even
  // whitespace-only, resolves to 'credited' (FR-007's "ambiguous → cautious" edge case).
  // Only a genuinely absent/empty field means "no recorded copyright holder" (FR-005).
  const hasRecordedCopyright = typeof raw === 'string' && raw.length > 0;
  const label = raw?.trim();
  return {
    imageUrl: obs.media.hdUrl ?? obs.media.url,
    title: obs.title,
    explanation: obs.explanation,
    // `source.sourceUrl` is now the real APOD article permalink end-to-end (tasks.md
    // T031-T033) — the `?? obs.media.url` fallback only guards a theoretical missing value.
    credit: hasRecordedCopyright
      ? { kind: 'credited', sourceUrl: obs.source.sourceUrl ?? obs.media.url }
      : { kind: 'public-domain' },
    creditLabel: hasRecordedCopyright ? label || undefined : undefined,
  };
}
