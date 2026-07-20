import type { ConditionsSnapshot, PressureTrend } from './useConditions';
import type { Period } from './solunar';

export interface VerdictWindow {
  start: Date;
  end: Date;
  kind: 'major' | 'minor';
  tideAligned: boolean;
}

export interface Verdict {
  score: number; // 0-100
  label: 'Strong bite window' | 'Good bite window' | 'Slow window expected' | 'No data yet';
  window: VerdictWindow | null;
  reasons: string[];
}

function tideAlignsWith(period: Period, tides: ConditionsSnapshot['tides']): boolean {
  const bufferMs = 90 * 60 * 1000;
  const mid = (period.start.getTime() + period.end.getTime()) / 2;
  return tides.some((t) => Math.abs(t.time.getTime() - mid) <= bufferMs);
}

function pressureReason(trend: PressureTrend): string {
  switch (trend) {
    case 'falling':
      return 'Barometric pressure is falling, which often triggers more aggressive feeding before conditions change.';
    case 'rising':
      return 'Pressure is rising, which can make fish less active — still worth fishing the window, just temper expectations.';
    case 'steady':
    default:
      return 'Pressure is steady, a generally reliable backdrop for a normal bite.';
  }
}

export function computeVerdict(snapshot: ConditionsSnapshot | null): Verdict {
  if (!snapshot) {
    return { score: 0, label: 'No data yet', window: null, reasons: ['Waiting on conditions data.'] };
  }

  const candidates: VerdictWindow[] = [
    ...snapshot.solunar.major.map((p) => ({ ...p, kind: 'major' as const, tideAligned: tideAlignsWith(p, snapshot.tides) })),
    ...snapshot.solunar.minor.map((p) => ({ ...p, kind: 'minor' as const, tideAligned: tideAlignsWith(p, snapshot.tides) })),
  ];

  if (candidates.length === 0) {
    return { score: 30, label: 'Slow window expected', window: null, reasons: ['No solunar period data available for today.', pressureReason(snapshot.now.pressureTrend)] };
  }

  candidates.sort((a, b) => {
    const weightA = (a.kind === 'major' ? 3 : 1) + (a.tideAligned ? 2 : 0);
    const weightB = (b.kind === 'major' ? 3 : 1) + (b.tideAligned ? 2 : 0);
    if (weightB !== weightA) return weightB - weightA;
    return a.start.getTime() - b.start.getTime();
  });

  const best = candidates[0];
  const weight = (best.kind === 'major' ? 3 : 1) + (best.tideAligned ? 2 : 0);
  let score = Math.round((weight / 5) * 80);

  if (snapshot.now.pressureTrend === 'falling') score += 12;
  if (snapshot.now.pressureTrend === 'rising') score -= 10;
  score = Math.max(5, Math.min(100, score));

  const label: Verdict['label'] = score >= 70 ? 'Strong bite window' : score >= 40 ? 'Good bite window' : 'Slow window expected';

  const reasons: string[] = [
    best.kind === 'major'
      ? 'Falls during a major solunar period, when the moon is overhead or underfoot — historically the strongest feeding trigger.'
      : 'Falls during a minor solunar period, tied to moonrise/moonset.',
    best.tideAligned
      ? "Tide is actively moving (near a high or low) during this window — moving water tends to trigger feeding, especially near structure."
      : 'Tide is relatively slack during this window, which can mean a slower bite even during the solunar period.',
    pressureReason(snapshot.now.pressureTrend),
  ];

  return { score, label, window: best, reasons };
}
