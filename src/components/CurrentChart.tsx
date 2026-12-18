import type { CurrentEvent } from '../lib/api/noaaCurrents';
import { EventCurveChart } from './EventCurveChart';

const LABEL: Record<CurrentEvent['type'], string> = { flood: 'Flood', ebb: 'Ebb', slack: 'Slack' };

/** Today's current speed through the predicted flood, ebb and slack times. */
export function CurrentChart({ currents }: { currents: CurrentEvent[] }) {
  const todayKey = new Date().toDateString();
  const today = currents.filter((c) => c.time.toDateString() === todayKey);

  if (today.length < 2) {
    return <p className="text-sm text-ink-muted">Current data unavailable for today.</p>;
  }

  return (
    <EventCurveChart
      title="Today's current"
      minValue={0}
      points={today.map((c) => ({
        time: c.time,
        value: c.speedKnots,
        label: LABEL[c.type],
        color: c.type === 'flood' ? 'var(--color-mint)' : 'var(--color-ink-muted)',
        crossing: c.type === 'slack',
        labelBelow: c.type === 'slack',
      }))}
    />
  );
}
