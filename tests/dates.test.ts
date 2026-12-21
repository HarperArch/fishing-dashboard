import { describe, expect, it } from 'vitest';
import { parseDateKey, toDateKey } from '../src/lib/dates';

describe('date helpers', () => {
  it('runs in Florida time, which the rest of the date tests depend on', () => {
    expect(new Date(2026, 0, 15).getTimezoneOffset()).toBe(300);
    expect(new Date(2026, 6, 15).getTimezoneOffset()).toBe(240);
  });

  it.each(['2026-12-12', '2026-12-12T00:00:00.000Z', '2026-12-12T05:00:00.000Z'])(
    'reads %s as December 12 in local time, not the day before',
    (value) => {
      const date = parseDateKey(value);
      expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2026, 11, 12, 0]);
      expect(toDateKey(date)).toBe('2026-12-12');
    }
  );

  it("uses the local day, not UTC's, late on a Florida evening", () => {
    const lateEvening = new Date('2026-12-18T23:30:00-05:00'); // already Dec 19 in UTC
    expect(lateEvening.toISOString().slice(0, 10)).toBe('2026-12-19');
    expect(toDateKey(lateEvening)).toBe('2026-12-18');
  });
});
