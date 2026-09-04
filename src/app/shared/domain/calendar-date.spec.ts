import { CalendarDate } from './calendar-date';

describe('CalendarDate', () => {
  it('parses valid date', () => {
    const d = CalendarDate.fromString('2026-09-04');
    expect(d.toString()).toBe('2026-09-04');
  });

  it('rejects invalid format', () => {
    expect(() => CalendarDate.fromString('2026/09/04')).toThrow('Invalid CalendarDate format');
  });

  it('rejects invalid date value', () => {
    expect(() => CalendarDate.fromString('2026-13-01')).toThrow('Invalid CalendarDate');
  });

  it('detects future date', () => {
    expect(CalendarDate.fromString('2099-01-01').isFuture()).toBe(true);
  });

  it('detects past date as not future', () => {
    expect(CalendarDate.fromString('2020-01-01').isFuture()).toBe(false);
  });

  it('calculates day diff', () => {
    const a = CalendarDate.fromString('2026-09-01');
    const b = CalendarDate.fromString('2026-09-08');
    expect(a.daysDiff(b)).toBe(7);
  });

  it('addDays handles month boundary', () => {
    const d = CalendarDate.fromString('2026-01-28').addDays(7);
    expect(d.toString()).toBe('2026-02-04');
  });
});
