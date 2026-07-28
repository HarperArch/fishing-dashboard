import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { useConditions } from '../lib/useConditions';
import { computeWeeklyOutlook, type DayOutlook } from '../lib/weeklyOutlook';
import type { HourScore } from '../lib/biteTimeline';

const CARD_STYLE: Record<HourScore['label'], string> = {
  Excellent: 'border-teal-400/40 bg-teal-400/10',
  'Very Good': 'border-teal-400/25 bg-teal-400/5',
  Good: 'border-sun-400/40 bg-sun-400/10',
  Fair: 'border-sun-500/25 bg-sun-500/5',
  Poor: 'border-deep-700 bg-deep-900/40',
};

const LABEL_COLOR: Record<HourScore['label'], string> = {
  Excellent: 'text-teal-300',
  'Very Good': 'text-teal-300/90',
  Good: 'text-sun-400',
  Fair: 'text-sun-500/90',
  Poor: 'text-sand-200/50',
};

const CONFIDENCE_STYLE: Record<DayOutlook['confidence'], { dot: string; text: string; label: string }> = {
  high: { dot: 'bg-teal-400', text: 'text-sand-200/60', label: 'High confidence' },
  medium: { dot: 'bg-sun-400', text: 'text-sand-200/50', label: 'Medium confidence' },
  low: { dot: 'bg-sand-200/30', text: 'text-sand-200/40', label: 'Rough guide only' },
};

function fmtDay(d: Date): string {
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

function fmtTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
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
          {activeSpot?.name ?? 'your spot'} — same scoring as today's forecast, projected across the week.
          Forecast accuracy drops the further out you go; treat days 5-7 as a rough guide, not a precise call.{' '}
          <Link to="/help#scoring" className="text-teal-300/80 underline">
            How this works
          </Link>
        </p>
      </div>

      {!activeSpot && <p className="text-sm text-sand-200/50">No spot selected — pick one from the Spots tab.</p>}
      {loading && !data && <p className="text-sm text-sand-200/50">Loading the week's conditions…</p>}

      <div className="space-y-2">
        {days.map((d, i) => {
          const confidence = CONFIDENCE_STYLE[d.confidence];
          return (
            <div key={i} className={`rounded-xl border p-3 ${CARD_STYLE[d.label]}`}>
              <div className="flex items-center justify-between">
                <span className="font-display text-sm text-sand-200">{fmtDay(d.date)}</span>
                <span className={`text-xs font-medium ${LABEL_COLOR[d.label]}`}>
                  {d.label} · {d.score}%
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs">
                <span className="text-sand-200/70">Best window around {fmtTime(d.peakTime)}</span>
                <span className={`flex items-center gap-1.5 ${confidence.text}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${confidence.dot}`} />
                  {confidence.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
