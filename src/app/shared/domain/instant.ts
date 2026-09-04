export class Instant {
  private constructor(readonly value: string) {}

  static now(): Instant {
    return new Instant(new Date().toISOString());
  }

  static fromString(value: string): Instant {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid Instant: ${value}`);
    }
    return new Instant(date.toISOString());
  }

  toString(): string {
    return this.value;
  }
}
