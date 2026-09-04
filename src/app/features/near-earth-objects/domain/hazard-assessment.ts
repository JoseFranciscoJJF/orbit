export interface HazardAssessment {
  readonly isPotentiallyHazardous: boolean; // from source only — never inferred locally (BR-101)
  readonly isSentryObject: boolean;
}
