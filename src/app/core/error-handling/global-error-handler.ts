import { ErrorHandler, Injectable, inject } from '@angular/core';
import { AppConfig } from '../config/app-config';

/**
 * Safety net for unexpected/unhandled errors (client-side crashes), not for
 * expected provider/application errors — those are translated to UX states
 * at the feature boundary (BR-027), not caught here.
 *
 * TODO (Fase 2+): wire into observability (plan.md §33) once it exists.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly config = inject(AppConfig);

  handleError(error: unknown): void {
    if (!this.config.production) {
      console.error('[ORBIT] Unhandled error:', error);
      return;
    }

    // Produção: nunca expor stack trace/detalhe técnico ao utilizador (BR-027).
    // Por agora só regista; observabilidade estruturada fica para Fase 2+.
    console.error('[ORBIT] Unhandled error');
  }
}
