import type { ConditionsSnapshot, PressureTrend } from './useConditions';
import type { Period } from './solunar';

export interface VerdictWindow {
  start: Date;
  end: Date;
  kind: 'major' | 'minor';
  tideAligned: boolean;
  /** True once today's windows are over and this is the next day's. */
  tomorrow: boolean;
}

export type ReasonTone = 'good' | 'warn' | 'bad';

export interface VerdictReason {
  text: string;
  tone: ReasonTone;
}

export interface Verdict {
  score: number; // 0-100
  label: 'Strong bite window' | 'Good bite window' | 'Slow window expected' | 'No data yet';
  window: VerdictWindow | null;
  reasons: VerdictReason[];
}

function tideAlignsWith(period: Period, tides: ConditionsSnapshot['tides']): boolean {
  const bufferMs = 90 * 60 * 1000;
  const mid = (period.start.getTime() + period.end.getTime()) / 2;
  return tides.some((t) => Math.abs(t.time.getTime() - mid) <= bufferMs);
}

function pressureFactor(trend: PressureTrend): { delta: number; reason: VerdictReason } {
  switch (trend) {
    case 'falling':
      return { delta: 12, reason: { text: 'Falling pressure should increase feeding activity before conditions change.', tone: 'good' } };
    case 'rising':
      return { delta: -10, reason: { text: 'Rising pressure can make fish less active — still worth fishing, just temper expectations.', tone: 'warn' } };
    case 'steady':
    default:
      return { delta: 0, reason: { text: 'Pressure is steady, a generally reliable backdrop for a normal bite.', tone: 'good' } };
  }
}

function windFactor(windMph: number): { delta: number; reason: VerdictReason | null } {
  if (windMph >= 22) {
    return { delta: -15, reason: { text: `Wind is high (${Math.round(windMph)} mph) — expect rough water; fish a protected shoreline or cove.`, tone: 'bad' } };
  }
  if (windMph >= 15) {
    return { delta: -8, reason: { text: `Wind is picking up (${Math.round(windMph)} mph) — choppier water and tougher casting.`, tone: 'warn' } };
  }
  if (windMph <= 8) {
    return { delta: 4, reason: { text: 'Light wind should keep the water calm and fish less easily spooked.', tone: 'good' } };
  }
  return { delta: 0, reason: null };
}

function rainfallFactor(recentRainfallMm: number): { delta: number; reason: VerdictReason | null } {
  if (recentRainfallMm >= 12) {
    return { delta: -8, reason: { text: 'Heavy rain in the last 24h likely means murky, runoff-heavy water — fish may be harder to find.', tone: 'warn' } };
  }
  if (recentRainfallMm >= 1) {
    return { delta: 3, reason: { text: 'Recent light rain can get fish moving as fresh water and bait wash in.', tone: 'good' } };
  }
  return { delta: 0, reason: null };
}

function waterTempFactor(seaSurfaceTempF: number): { delta: number; reason: VerdictReason | null } {
  if (seaSurfaceTempF <= 0) return { delta: 0, reason: null }; // no data
  if (seaSurfaceTempF < 60) {
    return { delta: -10, reason: { text: `Water is cold (${Math.round(seaSurfaceTempF)}°F) — expect a slower, deeper bite.`, tone: 'warn' } };
  }
  if (seaSurfaceTempF > 88) {
    return { delta: -8, reason: { text: `Water is warm (${Math.round(seaSurfaceTempF)}°F) — fish may go deeper midday; target dawn and dusk.`, tone: 'warn' } };
  }
  return { delta: 0, reason: null };
}

/** Today's sunrise or sunset moved to another day; it shifts by about a minute a day. */
function onDayOf(day: Date, time: Date): Date {
  const moved = new Date(day);
  moved.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return moved;
}

function twilightReason(windowStart: Date, sunrise: Date, sunset: Date): VerdictReason | null {
  const bufferMs = 90 * 60 * 1000;
  const nearSunrise = Math.abs(windowStart.getTime() - sunrise.getTime()) <= bufferMs;
  const nearSunset = Math.abs(windowStart.getTime() - sunset.getTime()) <= bufferMs;
  if (!nearSunrise && !nearSunset) return null;

  const target = nearSunrise ? sunrise : sunset;
  const label = nearSunrise ? 'Sunrise' : 'Sunset';
  const diffMin = Math.round((target.getTime() - Date.now()) / 60000);

  if (diffMin > 0 && diffMin <= 180) {
    return { text: `${label} is in ${diffMin} minutes — low light often means a more active bite.`, tone: 'good' };
  }
  return { text: `This window lines up with ${label.toLowerCase()} — low light often means a more active bite.`, tone: 'good' };
}

const midpoint = (p: Period) => new Date((p.start.getTime() + p.end.getTime()) / 2);

/** Forecast for the hour nearest `time`, in the same shape as `snapshot.now`. */
function forecastAt(snapshot: ConditionsSnapshot, time: Date) {
  const { hourly } = snapshot;
  let idx = 0;
  hourly.time.forEach((t, i) => {
    if (Math.abs(t.getTime() - time.getTime()) < Math.abs(hourly.time[idx].getTime() - time.getTime())) idx = i;
  });
  const delta = hourly.pressureMb[idx] - hourly.pressureMb[Math.max(0, idx - 3)];
  const pressureTrend: PressureTrend = delta > 0.7 ? 'rising' : delta < -0.7 ? 'falling' : 'steady';
  return { pressureTrend, windSpeedMph: hourly.windSpeedMph[idx], seaSurfaceTempF: hourly.seaSurfaceTempF[idx] };
}

/** Scores the best window still ahead: today's if any are left (including one
 * already under way), otherwise tomorrow's. */
export function computeVerdict(snapshot: ConditionsSnapshot | null, now = new Date()): Verdict {
  if (!snapshot) {
    return { score: 0, label: 'No data yet', window: null, reasons: [{ text: 'Waiting on conditions data.', tone: 'warn' }] };
  }

  const windowsOn = (day: Date, tomorrow: boolean): VerdictWindow[] =>
    (['major', 'minor'] as const).flatMap((kind) =>
      snapshot.solunarWeek[kind]
        // By midpoint, so a window straddling midnight belongs to one day only.
        .filter((p) => p.end > now && midpoint(p).toDateString() === day.toDateString())
        .map((p) => ({ ...p, kind, tideAligned: tideAlignsWith(p, snapshot.tides), tomorrow }))
    );

  const nextDay = new Date(now);
  nextDay.setDate(nextDay.getDate() + 1);
  let candidates = windowsOn(now, false);
  if (candidates.length === 0) candidates = windowsOn(nextDay, true);

  if (candidates.length === 0) {
    const pressure = pressureFactor(snapshot.now.pressureTrend);
    return { score: 30, label: 'Slow window expected', window: null, reasons: [{ text: 'No solunar period data available.', tone: 'warn' }, pressure.reason] };
  }

  candidates.sort((a, b) => {
    const weightA = (a.kind === 'major' ? 3 : 1) + (a.tideAligned ? 2 : 0);
    const weightB = (b.kind === 'major' ? 3 : 1) + (b.tideAligned ? 2 : 0);
    if (weightB !== weightA) return weightB - weightA;
    return a.start.getTime() - b.start.getTime();
  });

  const best = candidates[0];
  const weight = (best.kind === 'major' ? 3 : 1) + (best.tideAligned ? 2 : 0);
  let score = Math.round((weight / 5) * 70);

  const reasons: VerdictReason[] = [
    {
      text:
        best.kind === 'major'
          ? 'Falls during a major solunar period, when the moon is overhead or underfoot — historically the strongest feeding trigger.'
          : 'Falls during a minor solunar period, tied to moonrise/moonset.',
      tone: 'good',
    },
    {
      text: best.tideAligned
        ? 'Tide is actively moving (near a high or low) during this window — moving water tends to trigger feeding, especially near structure.'
        : 'Tide is relatively slack during this window, which can mean a slower bite even during the solunar period.',
      tone: best.tideAligned ? 'good' : 'warn',
    },
  ];

  const conditions = best.tomorrow ? forecastAt(snapshot, midpoint(best)) : snapshot.now;

  const pressure = pressureFactor(conditions.pressureTrend);
  score += pressure.delta;
  reasons.push(pressure.reason);

  const wind = windFactor(conditions.windSpeedMph);
  score += wind.delta;
  if (wind.reason) reasons.push(wind.reason);

  const rain = rainfallFactor(snapshot.now.recentRainfallMm);
  score += rain.delta;
  if (rain.reason) reasons.push(rain.reason);

  const waterTemp = waterTempFactor(conditions.seaSurfaceTempF);
  score += waterTemp.delta;
  if (waterTemp.reason) reasons.push(waterTemp.reason);

  const twilight = twilightReason(best.start, onDayOf(best.start, snapshot.sunrise), onDayOf(best.start, snapshot.sunset));
  if (twilight) reasons.push(twilight);

  score = Math.max(5, Math.min(100, Math.round(score)));

  const label: Verdict['label'] = score >= 70 ? 'Strong bite window' : score >= 40 ? 'Good bite window' : 'Slow window expected';

  return { score, label, window: best, reasons };
}
