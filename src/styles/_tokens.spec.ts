// FR-009/T027b — regression guard so a future token edit can't silently drop below WCAG
// AA again (this is exactly how the original #6b7284 @ 4.19:1 failure went unnoticed).
// Values below are copied from `_tokens.scss` — keep in sync if that file changes; a
// plain `fs.readFileSync` isn't viable here (no Node types/ESM `__dirname` in this
// browser-targeted project, and adding `@types/node` would be a new dependency for a
// single test — see spec.md Assumptions, "no new dependencies").
const TOKENS = {
  'color-bg': '#05070c',
  'color-surface-1': '#0b0e16',
  'color-text-primary': '#f2f4f8',
  'color-text-secondary': '#a6adbe',
  'color-text-tertiary': '#747b8d',
  'color-accent-blue': '#5b8def',
  'color-warning': '#e8a33d',
  'color-error': '#e4636f',
} as const;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const [R, G, B] = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const L1 = relativeLuminance(hexToRgb(fgHex)) + 0.05;
  const L2 = relativeLuminance(hexToRgb(bgHex)) + 0.05;
  return L1 > L2 ? L1 / L2 : L2 / L1;
}

describe('Design tokens — WCAG AA contrast (FR-009)', () => {
  const normalTextPairs: [keyof typeof TOKENS, keyof typeof TOKENS][] = [
    ['color-text-primary', 'color-bg'],
    ['color-text-secondary', 'color-bg'],
    ['color-text-tertiary', 'color-bg'],
    ['color-text-primary', 'color-surface-1'],
    ['color-text-secondary', 'color-surface-1'],
    ['color-text-tertiary', 'color-surface-1'],
    ['color-accent-blue', 'color-bg'],
    ['color-warning', 'color-bg'],
    ['color-error', 'color-bg'],
  ];

  it.each(normalTextPairs)('%s on %s meets 4.5:1', (fg, bg) => {
    expect(contrastRatio(TOKENS[fg], TOKENS[bg])).toBeGreaterThanOrEqual(4.5);
  });
});
