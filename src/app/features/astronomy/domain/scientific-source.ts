import { Instant } from '../../../shared/domain/instant';

export interface ScientificSource {
  readonly provider: 'NASA';
  readonly retrievedAt: Instant; // BR-012, BR-040
  readonly copyright?: string; // absent is valid — never invent (BR-004, BR-021)
  readonly sourceUrl?: string;
}
