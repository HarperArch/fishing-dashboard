import { describe, expect, it } from 'vitest';
import { getSolunarTimes, type Period } from '../src/lib/solunar';
import type { ConditionsSnapshot } from '../src/lib/useConditions';
import { computeVerdict } from '../src/lib/verdict';

const HOUR = 3_600_000;
const midpoint = (p: Period) => new Date((p.start.getTime() + p.end.getTime()) / 2);

/** Conditions for a day that is calm now but windy tomorrow, so which forecast
 * the verdict used shows up in its reasons. */
function snapshotFor(day: Date): ConditionsSnapshot {
  const week: { major: Period[]; minor: Period[] } = { major: [], minor: [] };
  for (let i = 0; i < 7; i++) {
    const d = new Date(day);
    d.setDate(d.getDate() + i);
    const s = getSolunarTimes(d, 30.7, -81.43);
    week.major.push(...s.major);
    week.minor.push(...s.minor);
  }
  const hour = (h: number) => {
    const t = new Date(day);
    t.setHours(h, 15, 0, 0);
    return t;
  };
  const time = Array.from({ length: 72 }, (_, i) => new Date(day.getTime() + i * HOUR));
  return {
    now: { pressureTrend: 'steady', windSpeedMph: 5, recentRainfallMm: 0, seaSurfaceTempF: 70 },
    sunrise: hour(7),
    sunset: hour(17),
    tides: [],
    solunarWeek: week,
    hourly: {
      time,
      windSpeedMph: time.map(() => 30),
      pressureMb: time.map(() => 1015),
      seaSurfaceTempF: time.map(() => 70),
    },
  } as unknown as ConditionsSnapshot;
}

describe('computeVerdict best window', () => {
  it('never shows a window that is already over, at any time of day, across clock changes', () => {
    const counts = { today: 0, tomorrow: 0, underway: 0, none: 0 };
    // 90 days from each start: winter, the March clock change, and the November one.
    for (const start of ['2026-12-01T00:00:00', '2026-03-07T00:00:00', '2026-10-31T00:00:00']) {
      for (let d = 0; d < 30; d++) {
        const day = new Date(start);
        day.setDate(day.getDate() + d);
        const snapshot = snapshotFor(day);
        for (let half = 0; half < 48; half++) {
          const now = new Date(day);
          now.setHours(Math.floor(half / 2), (half % 2) * 30);

          const { window } = computeVerdict(snapshot, now);
          if (!window) {
            counts.none++;
            continue;
          }
          expect(window.end.getTime(), `window over at ${now}`).toBeGreaterThan(now.getTime());
          if (window.start <= now) counts.underway++;

          const wanted = new Date(now);
          if (window.tomorrow) wanted.setDate(wanted.getDate() + 1);
          expect(midpoint(window).toDateString()).toBe(wanted.toDateString());

          // Tomorrow's window is scored on tomorrow's forecast (windy), today's on current conditions (calm).
          const mentionsForecastWind = computeVerdict(snapshot, now).reasons.some((r) => r.text.includes('30 mph'));
          expect(mentionsForecastWind).toBe(window.tomorrow);
          counts[window.tomorrow ? 'tomorrow' : 'today']++;
        }
      }
    }
    expect(counts.none).toBe(0);
    // The loop must actually have covered each case, or the checks above prove nothing.
    expect(counts.today).toBeGreaterThan(0);
    expect(counts.tomorrow).toBeGreaterThan(0);
    expect(counts.underway).toBeGreaterThan(0);
  });

  it('says so when there is no data yet', () => {
    const verdict = computeVerdict(null);
    expect(verdict.window).toBeNull();
    expect(verdict.label).toBe('No data yet');
  });
});
