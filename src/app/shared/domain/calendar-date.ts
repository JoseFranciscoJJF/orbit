export class CalendarDate {
  private constructor(readonly value: string) {}

  static fromString(value: string): CalendarDate {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new Error(`Invalid CalendarDate format: ${value}`);
    }
    const date = new Date(value + 'T00:00:00Z');
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid CalendarDate: ${value}`);
    }
    return new CalendarDate(value);
  }

  static today(): CalendarDate {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return new CalendarDate(
      `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`,
    );
  }

  isFuture(): boolean {
    return this.value > CalendarDate.today().value;
  }

  isBefore(other: CalendarDate): boolean {
    return this.value < other.value;
  }

  isAfter(other: CalendarDate): boolean {
    return this.value > other.value;
  }

  daysDiff(other: CalendarDate): number {
    const a = new Date(this.value + 'T00:00:00Z').getTime();
    const b = new Date(other.value + 'T00:00:00Z').getTime();
    return Math.abs(Math.floor((b - a) / 86_400_000));
  }

  addDays(days: number): CalendarDate {
    const date = new Date(this.value + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + days);
    const pad = (n: number) => String(n).padStart(2, '0');
    return new CalendarDate(
      `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`,
    );
  }

  toString(): string {
    return this.value;
  }
}
