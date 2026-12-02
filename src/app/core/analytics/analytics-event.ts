import { Lang } from '../i18n/language.service';

export type DetailDrawerSource = 'astronomy' | 'explore' | 'search';

// Semantic product events (plan.md ARCH-054/§33) — deliberately distinct from
// Observability (BR-065): these describe what a visitor did, never how the system
// performed. No personal data, no persistent identifier — every field here is either
// a static enum/topic name or a boolean/count, never free text a user typed or an IP/
// device fingerprint.
export type AnalyticsEvent =
  | { name: 'observation_viewed'; isHistorical: boolean }
  | { name: 'neo_week_viewed'; direction: 'prev' | 'next' }
  | { name: 'explore_topic_selected'; topic: string }
  | { name: 'explore_see_more_clicked'; topic: string }
  | { name: 'search_performed' }
  | { name: 'detail_drawer_opened'; source: DetailDrawerSource }
  | { name: 'media_download_clicked'; source: DetailDrawerSource }
  | { name: 'media_source_viewed'; source: DetailDrawerSource }
  | { name: 'language_changed'; from: Lang; to: Lang }
  | { name: 'translation_requested'; targetLang: Lang };
