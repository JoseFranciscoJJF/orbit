// No determinism requirement here — unlike FallbackImage's day-of-year selection, /explore
// is CSR-only (research.md §7), so there is no SSR/client hydration mismatch to protect
// against (no NG0500 risk, this app's own documented hydration-bug history).
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
