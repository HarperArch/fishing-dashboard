import type { ConditionsSnapshot, PressureTrend } from './useConditions';
import type { TideEvent } from './api/noaaTides';
import type { Period } from './solunar';

export interface HourScore {
  time: Date;
  score: number; // 0-100
  label: 'Excellent' | 'Very Good' | 'Good' | 'Fair' | 'Poor';
  windMph: number;
  pressureMb: number;
  pressureTrend: PressureTrend;
  solunarPeriod: 'major' | 'minor' | null;
  nearestTide: { type: TideEvent['type']; time: Date; heightFt: number } | null;
  waveHeightFt: number;
  seaSurfaceTempF: number;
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

function nearestTideEvent(tides: TideEvent[], time: Date): HourScore['nearestTide'] {
  if (tides.length === 0) return null;
  let best = tides[0];
  let bestDiff = Math.abs(tides[0].time.getTime() - time.getTime());
  for (const t of tides) {
    const diff = Math.abs(t.time.getTime() - time.getTime());
    if (diff < bestDiff) {
      bestDiff = diff;
      best = t;
    }
  }
  return { type: best.type, time: best.time, heightFt: best.heightFt };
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

/** Scores bite quality hour-by-hour using the same signals as the daily
 * verdict (solunar, tide movement, pressure trend, wind), evaluated at each
 * hour's forecast instead of only "now". Also returns the raw per-hour
 * stats behind the score, for the hourly detail view. */
export function computeBiteTimeline(
  snapshot: ConditionsSnapshot,
  stepHours = 2,
  count = 8,
  solunarOverride?: { major: Period[]; minor: Period[] },
  startOverride?: Date
): HourScore[] {
  const solunar = solunarOverride ?? snapshot.solunar;
  const results: HourScore[] = [];
  let start: Date;
  if (startOverride) {
    start = startOverride;
  } else {
    start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 1);
  }

  for (let i = 0; i < count; i++) {
    const time = new Date(start.getTime() + i * stepHours * 60 * 60 * 1000);
    let score = 5;

    const solunarPeriod: HourScore['solunarPeriod'] = isWithin(time, solunar.major)
      ? 'major'
      : isWithin(time, solunar.minor)
        ? 'minor'
        : null;
    if (solunarPeriod === 'major') score += 40;
    else if (solunarPeriod === 'minor') score += 20;

    const nearestTideMs = Math.min(...snapshot.tides.map((t) => Math.abs(t.time.getTime() - time.getTime())), Infinity);
    if (nearestTideMs <= 90 * 60 * 1000) score += 20;
    else if (nearestTideMs <= 3 * 60 * 60 * 1000) score += 10;

    let windMph = 0;
    let pressureMb = 0;
    let pressureTrend: PressureTrend = 'steady';
    let waveHeightFt = 0;
    let seaSurfaceTempF = 0;

    if (snapshot.hourly.time.length > 0) {
      const idx = nearestIdx(snapshot.hourly.time, time);
      const prevIdx = Math.max(0, idx - 3);
      const pressureDelta = snapshot.hourly.pressureMb[idx] - snapshot.hourly.pressureMb[prevIdx];
      pressureTrend = pressureDelta < -0.7 ? 'falling' : pressureDelta > 0.7 ? 'rising' : 'steady';
      if (pressureTrend === 'falling') score += 15;
      else if (pressureTrend === 'rising') score -= 10;
      else score += 5;

      windMph = snapshot.hourly.windSpeedMph[idx];
      if (windMph >= 22) score -= 15;
      else if (windMph >= 15) score -= 8;
      else if (windMph <= 8) score += 5;

      pressureMb = snapshot.hourly.pressureMb[idx];
      waveHeightFt = snapshot.hourly.waveHeightFt[idx] ?? 0;
      seaSurfaceTempF = snapshot.hourly.seaSurfaceTempF[idx] ?? 0;
    }

    score = Math.max(0, Math.min(100, Math.round(score)));
    results.push({
      time,
      score,
      label: labelFor(score),
      windMph,
      pressureMb,
      pressureTrend,
      solunarPeriod,
      nearestTide: nearestTideEvent(snapshot.tides, time),
      waveHeightFt,
      seaSurfaceTempF,
    });
  }

  return results;
}
