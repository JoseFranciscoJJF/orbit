import { InjectionToken } from '@angular/core';
import { AnalyticsEvent } from './analytics-event';

// Same Repository-contract shape as AstronomyRepository/NeoRepository (ARCH-043) — an
// interface + InjectionToken, so the concrete sink is swappable without touching call
// sites. Today's only implementation (DefaultAnalyticsAdapter) sends nothing anywhere;
// a real GA4 adapter is a second implementation of this same interface, wired in behind
// this same token once consent UX exists (plan.md ARCH-054 lists GA4 as *an* adapter).
export interface AnalyticsPort {
  track(event: AnalyticsEvent): void;
}

// Default factory is a no-op, not absent — Analytics is cross-cutting (LanguageService,
// TranslatableText, DetailDrawer, several pages), unlike a per-feature Repository token.
// Requiring every one of those tests to wire a mock just to satisfy injection would be
// pure ceremony; the real app still gets DefaultAnalyticsAdapter explicitly (app.config.ts).
export const ANALYTICS_PORT = new InjectionToken<AnalyticsPort>('AnalyticsPort', {
  factory: () => ({ track: () => undefined }),
});
