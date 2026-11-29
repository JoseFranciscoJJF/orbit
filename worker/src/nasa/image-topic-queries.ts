// Curated multi-word English queries, not literal word-for-word translation of the
// Portuguese topic names — a bare single keyword (e.g. "moon") returns too much non-
// astronomy noise from the NASA Image Library (conference rooms, portraits, etc.).
// research.md §9.
export const IMAGE_TOPIC_QUERIES: Readonly<Record<string, string>> = {
  moon: 'moon lunar surface',
  mars: 'mars rover surface',
  sun: 'sun solar flare corona',
  aurora: 'aurora borealis northern lights',
  jupiter: 'jupiter great red spot',
  venus: 'venus planet surface',
  'milky-way': 'milky way galaxy night sky',
};

export function isKnownTopic(topic: string): topic is keyof typeof IMAGE_TOPIC_QUERIES {
  return topic in IMAGE_TOPIC_QUERIES;
}
