export interface Diameter {
  readonly minKm: number;
  readonly maxKm: number;
}

export interface Velocity {
  readonly kmPerSecond: number;
}

export interface Distance {
  readonly km: number;
  readonly lunar: number; // lunar distances — intuitive for non-specialists (BR-019)
}
