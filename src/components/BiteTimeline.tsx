import type { HourScore } from '../lib/biteTimeline';

const BAR_COLOR: Record<HourScore['label'], string> = {
  Excellent: 'bg-teal-400',
  'Very Good': 'bg-teal-400/70',
  Good: 'bg-sun-400',
  Fair: 'bg-sun-500/60',
  Poor: 'bg-deep-600',
};

function fmtHour(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric' }).replace(' ', '');
}

export function BiteTimeline({ hours }: { hours: HourScore[] }) {
  return (
    <div className="rounded-xl border border-deep-700 bg-deep-900/50 p-3.5 space-y-2">
      {hours.map((h, i) => (
        <div key={i} className="flex items-center gap-3 text-xs">
          <span className="w-10 shrink-0 text-sand-200/60">{fmtHour(h.time)}</span>
          <div className="flex-1 h-3 rounded-full bg-deep-950/60 overflow-hidden">
            <div className={`h-full rounded-full ${BAR_COLOR[h.label]}`} style={{ width: `${Math.max(6, h.score)}%` }} />
          </div>
          <span className="w-16 shrink-0 text-right text-sand-200/70">{h.label}</span>
        </div>
      ))}
    </div>
  );
}
