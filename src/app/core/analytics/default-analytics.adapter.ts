import { Injectable, inject } from '@angular/core';
import { AnalyticsPort } from './analytics.port';
import { AnalyticsEvent } from './analytics-event';
import { AppConfig } from '../config/app-config';

/**
 * Default AnalyticsPort implementation: logs to console in dev, no-ops in production.
 * No third-party SDK, no cookies, nothing leaves the device — deliberately, because the
 * privacy drawer (shared/ui/info-drawer/, footer "Privacidade") promises "we don't collect
 * personal data" today, and that stays true only as long as no real sink is wired in. A
 * real adapter (GA4 or otherwise) needs its own consent UX built alongside it — that pairs
 * with monetization (plan.md §34), not with this phase (same reasoning as
 * GlobalErrorHandler's own production branch, for the same BR-027-adjacent caution).
 */
@Injectable()
export class DefaultAnalyticsAdapter implements AnalyticsPort {
  private readonly config = inject(AppConfig);

  track(event: AnalyticsEvent): void {
    if (this.config.production) return;
    console.log(
      JSON.stringify({ level: 'info', type: 'analytics-event', timestamp: new Date().toISOString(), ...event }),
    );
  }
}
