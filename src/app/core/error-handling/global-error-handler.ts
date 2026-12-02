import { ErrorHandler, Injectable, inject } from '@angular/core';
import { AppConfig } from '../config/app-config';

/**
 * Safety net for unexpected/unhandled errors (client-side crashes), not for
 * expected provider/application errors — those are translated to UX states
 * at the feature boundary (BR-027), not caught here.
 *
 * Structured JSON line (plan.md §33, BR-065/BR-066) — same shape family as the
 * Worker's logger (worker/src/lib/logger.ts), so both sides read the same way
 * once Fase 8 wires an actual sink. No stack/error detail in production (BR-027
 * also applies to logs here, not just to what the user sees) — only in dev,
 * where the raw error is still printed as a second console.error argument for
 * the browser devtools object inspector.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly config = inject(AppConfig);

  handleError(error: unknown): void {
    const entry = {
      level: 'error',
      type: 'unhandled-error',
      environment: this.config.production ? 'production' : 'development',
      timestamp: new Date().toISOString(),
    };

    if (!this.config.production) {
      console.error(JSON.stringify(entry), error);
      return;
    }

    console.error(JSON.stringify(entry));
  }
}
