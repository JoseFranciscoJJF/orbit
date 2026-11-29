export type ImageTopicId = 'moon' | 'mars' | 'sun' | 'aurora' | 'jupiter' | 'venus' | 'milky-way';

export interface ImageTopic {
  readonly id: ImageTopicId;
  readonly labelKey: string;
}

// Closed v1 set (spec.md FR-009, auto-accepted Clarification) — Pluto and a generic
// "Planet" topic are explicitly excluded.
export const IMAGE_TOPICS: readonly ImageTopic[] = [
  { id: 'moon', labelKey: 'explore.topic.moon' },
  { id: 'mars', labelKey: 'explore.topic.mars' },
  { id: 'sun', labelKey: 'explore.topic.sun' },
  { id: 'aurora', labelKey: 'explore.topic.aurora' },
  { id: 'jupiter', labelKey: 'explore.topic.jupiter' },
  { id: 'venus', labelKey: 'explore.topic.venus' },
  { id: 'milky-way', labelKey: 'explore.topic.milky-way' },
];
