export type MediaCredit = { readonly kind: 'public-domain' } | { readonly kind: 'credited'; readonly sourceUrl: string };

export interface MediaDetail {
  readonly imageUrl: string;
  readonly title: string;
  readonly explanation: string | undefined;
  readonly credit: MediaCredit;
  // Human-readable credit text (e.g. "© Jane Smith") — distinct from `credit.kind`'s
  // action-gating role. FR-002 requires both the action and this text, independently.
  readonly creditLabel: string | undefined;
}
