import type { ConditionsSnapshot } from './useConditions';

export interface HourScore {
  time: Date;
  score: number; // 0-100
  label: 'Excellent' | 'Very Good' | 'Good' | 'Fair' | 'Poor';
}

function nearestIdx(times: Date[], target: Date): number {
  let best = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < times.length; i++) {
    const diff = Math.abs(times[i].getTime() - target.getTime());
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  }
  return best;
}

function labelFor(score: number): HourScore['label'] {
  if (score >= 80) return 'Excellent';
  if (score >= 65) return 'Very Good';
  if (score >= 50) return 'Good';
  if (score >= 30) return 'Fair';
  return 'Poor';
}

function isWithin(time: Date, periods: { start: Date; end: Date }[]): boolean {
  return periods.some((p) => time >= p.start && time <= p.end);
}

/** Scores bite quality hour-by-hour across today using the same signals as
 * the daily verdict (solunar, tide movement, pressure trend, wind), just
 * evaluated at each hour's forecast instead of only "now". */
export function computeBiteTimeline(snapshot: ConditionsSnapshot, stepHours = 2, count = 8): HourScore[] {
  const results: HourScore[] = [];
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);

  for (let i = 0; i < count; i++) {
    const time = new Date(start.getTime() + i * stepHours * 60 * 60 * 1000);
    let score = 5;

    if (isWithin(time, snapshot.solunar.major)) score += 40;
    else if (isWithin(time, snapshot.solunar.minor)) score += 20;

    const nearestTideMs = Math.min(...snapshot.tides.map((t) => Math.abs(t.time.getTime() - time.getTime())), Infinity);
    if (nearestTideMs <= 90 * 60 * 1000) score += 20;
    else if (nearestTideMs <= 3 * 60 * 60 * 1000) score += 10;

    if (snapshot.hourly.time.length > 0) {
      const idx = nearestIdx(snapshot.hourly.time, time);
      const prevIdx = Math.max(0, idx - 3);
      const pressureDelta = snapshot.hourly.pressureMb[idx] - snapshot.hourly.pressureMb[prevIdx];
      if (pressureDelta < -0.7) score += 15;
      else if (pressureDelta > 0.7) score -= 10;
      else score += 5;

      const wind = snapshot.hourly.windSpeedMph[idx];
      if (wind >= 22) score -= 15;
      else if (wind >= 15) score -= 8;
      else if (wind <= 8) score += 5;
    }

    score = Math.max(0, Math.min(100, Math.round(score)));
    results.push({ time, score, label: labelFor(score) });
  }

  return results;
}
