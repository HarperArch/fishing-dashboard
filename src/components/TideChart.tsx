import type { TideEvent } from '../lib/api/noaaTides';
import { EventCurveChart } from './EventCurveChart';

/** Today's tide curve through the predicted highs and lows. */
export function TideChart({ tides }: { tides: TideEvent[] }) {
  const todayKey = new Date().toDateString();
  const today = tides.filter((t) => t.time.toDateString() === todayKey);

  if (today.length < 2) {
    return <p className="text-sm text-ink-muted">Tide data unavailable for today.</p>;
  }

  return (
    <EventCurveChart
      title="Today's tides"
      points={today.map((t) => ({
        time: t.time,
        value: t.heightFt,
        label: t.type === 'high' ? 'High' : 'Low',
        color: t.type === 'high' ? 'var(--color-mint)' : 'var(--color-ink-muted)',
        labelBelow: t.type === 'low',
      }))}
    />
  );
}
