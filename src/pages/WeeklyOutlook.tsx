import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { useConditions } from '../lib/useConditions';
import { computeWeeklyOutlook, type DayOutlook } from '../lib/weeklyOutlook';
import type { HourScore } from '../lib/biteTimeline';

const BAR_COLOR: Record<HourScore['label'], string> = {
  Excellent: 'bg-gradient-to-r from-teal-400 to-teal-300',
  'Very Good': 'bg-teal-400/70',
  Good: 'bg-sun-400',
  Fair: 'bg-sun-500/60',
  Poor: 'bg-deep-600',
};

// Bars/rows fade for lower-confidence days rather than a separate badge —
// the intro paragraph explains what the fade means once, up front.
const CONFIDENCE_OPACITY: Record<DayOutlook['confidence'], string> = {
  high: 'opacity-100',
  medium: 'opacity-80',
  low: 'opacity-50',
};

function fmtDay(d: Date): string {
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

function fmtTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function toDateParam(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function WeeklyOutlook() {
  const { activeSpot } = useAppState();
  const { data, loading } = useConditions(activeSpot?.coords ?? null);
  const days = useMemo(() => (data ? computeWeeklyOutlook(data) : []), [data]);

  return (
    <div className="space-y-4">
      <Link to="/" className="flex items-center gap-1 text-sm text-sand-200/60 hover:text-sand-200">
        <ChevronLeft size={16} /> Back to Dashboard
      </Link>

      <div>
        <h1 className="font-display text-lg text-sand-200">7-Day Outlook</h1>
        <p className="text-xs text-sand-200/50 mt-0.5">
          {activeSpot?.name ?? 'your spot'} — same scoring as today's forecast, projected across the week. Forecast
          accuracy drops the further out you go — later days are shown dimmer, treat those as a rough guide, not a
          precise call.{' '}
          <Link to="/help#scoring" className="text-teal-300/80 underline">
            How this works
          </Link>
        </p>
      </div>

      {!activeSpot && <p className="text-sm text-sand-200/50">No spot selected — pick one from the Spots tab.</p>}
      {loading && !data && <p className="text-sm text-sand-200/50">Loading the week's conditions…</p>}

      <div className="space-y-2">
        {days.map((d, i) => (
          <Link
            key={i}
            to={`/hourly?date=${toDateParam(d.date)}`}
            className={`block rounded-xl border p-3 transition-opacity hover:border-deep-600 ${CONFIDENCE_OPACITY[d.confidence]} ${
              d.label === 'Excellent'
                ? 'border-teal-300/35 bg-gradient-to-br from-teal-400/15 to-teal-300/5'
                : 'border-deep-700 bg-deep-900/40'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-display text-sm text-sand-200">{fmtDay(d.date)}</span>
              <span className="text-xs text-sand-200/50">{d.label}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-display text-2xl text-sand-200 w-14 shrink-0">
                {d.score}
                <span className="text-sm text-sand-200/40">%</span>
              </span>
              <div className="flex-1 h-2 rounded-full bg-deep-950/60 overflow-hidden">
                <div className={`h-full rounded-full ${BAR_COLOR[d.label]}`} style={{ width: `${Math.max(6, d.score)}%` }} />
              </div>
              <span className="w-16 shrink-0 text-right text-xs text-sand-200/50">{fmtTime(d.peakTime)}</span>
              <ChevronRight size={14} className="shrink-0 text-sand-200/30" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
