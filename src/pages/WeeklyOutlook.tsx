import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { useConditions } from '../lib/useConditions';
import { computeWeeklyOutlook, type DayOutlook } from '../lib/weeklyOutlook';
import { Card, Chip, PageHeader, SegmentMeter } from '../components/ui';

const CONFIDENCE_LABEL: Record<DayOutlook['confidence'], string> = {
  high: 'High confidence',
  medium: 'Medium confidence',
  low: 'Rough guide',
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

  // On a tie, the earliest day wins because its forecast is the most certain.
  const bestDay = days.find((d) => d.score === Math.max(...days.map((x) => x.score)));

  return (
    <div className="space-y-4">
      <PageHeader lead="Your week" title="7-Day Outlook" backTo="/" />
      <p className="text-sm text-ink-muted">
        {activeSpot?.name ?? 'Your spot'}. Tide and moon times stay exact, but wind and pressure get less certain
        further out.{' '}
        <Link to="/help#scoring" className="text-accent underline">
          How this works
        </Link>
      </p>

      {!activeSpot && <Card className="text-sm text-ink-muted">No spot selected — pick one from the Spots tab.</Card>}
      {loading && !data && <Card className="text-sm text-ink-muted">Loading the week's conditions…</Card>}
      {activeSpot && !loading && !data && (
        <Card className="text-sm text-ink-muted">Conditions aren't available right now.</Card>
      )}

      <div className="space-y-2">
        {days.map((d) => (
          <Link
            key={d.date.toISOString()}
            to={`/hourly?date=${toDateParam(d.date)}`}
            className={`block rounded-card bg-surface p-4 ${d === bestDay ? 'ring-2 ring-mint' : ''}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-semibold text-ink">{fmtDay(d.date)}</span>
              {d === bestDay ? (
                <Chip className="bg-mint text-deep-950">Best of the week</Chip>
              ) : (
                <span className="text-sm text-ink-muted">{d.label}</span>
              )}
            </div>
            <div className="mt-3 flex items-center gap-4">
              <span className="w-14 shrink-0 text-4xl font-semibold leading-none text-ink">{d.score}</span>
              <div className="min-w-0 flex-1">
                <SegmentMeter score={d.score} label={`Bite score for ${fmtDay(d.date)}`} />
              </div>
              <ChevronRight size={20} className="shrink-0 text-accent" />
            </div>
            <div className="mt-3 flex justify-between gap-2 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5">
                <Clock size={14} /> Peaks around {fmtTime(d.peakTime)}
              </span>
              <span>{CONFIDENCE_LABEL[d.confidence]}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
