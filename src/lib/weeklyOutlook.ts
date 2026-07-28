import type { ConditionsSnapshot } from './useConditions';
import { computeBiteTimeline, type HourScore } from './biteTimeline';

export interface DayOutlook {
  date: Date;
  score: number;
  label: HourScore['label'];
  peakTime: Date;
  confidence: 'high' | 'medium' | 'low';
}

// Weather forecast skill drops off sharply past a few days — this isn't an
// app limitation, it's how numerical weather prediction works. Surface that
// as a confidence tier rather than presenting day 7 as precisely as tomorrow.
function confidenceForDayOffset(offset: number): DayOutlook['confidence'] {
  if (offset <= 1) return 'high';
  if (offset <= 4) return 'medium';
  return 'low';
}

/** Daily rollup of the same computeBiteTimeline scoring already used for the
 * current-day forecast, just fed a week of solunar/tide/weather data instead
 * of today's — one card per day, headlined by that day's best window. */
export function computeWeeklyOutlook(snapshot: ConditionsSnapshot): DayOutlook[] {
  const hours = computeBiteTimeline(snapshot, 2, 84, snapshot.solunarWeek); // 7 days x 12 two-hour steps

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const byDay = new Map<string, HourScore[]>();
  for (const h of hours) {
    const key = h.time.toDateString();
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key)!.push(h);
  }

  const days: DayOutlook[] = [];
  for (const [key, dayHours] of byDay) {
    const best = dayHours.reduce((a, b) => (b.score > a.score ? b : a));
    const dayDate = new Date(key);
    const offset = Math.round((dayDate.getTime() - today.getTime()) / 86400000);
    days.push({
      date: dayDate,
      score: best.score,
      label: best.label,
      peakTime: best.time,
      confidence: confidenceForDayOffset(offset),
    });
  }

  // The 168-hour window starts from "now" rather than midnight, so it spills
  // a few hours into an 8th calendar day — cap to exactly 7 days.
  return days.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 7);
}
