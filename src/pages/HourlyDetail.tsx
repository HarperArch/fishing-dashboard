import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, Wind, Gauge, Thermometer, Waves as WavesIcon, Moon } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { useConditions } from '../lib/useConditions';
import { computeBiteTimeline, type HourScore } from '../lib/biteTimeline';
import { Card, Chip, PageHeader, SegmentMeter } from '../components/ui';

// Below this an hour collapses to one line that expands on tap.
const WORTH_FISHING_SCORE = 50;

const trendArrow: Record<HourScore['pressureTrend'], string> = { rising: '↑', falling: '↓', steady: '→' };

function fmtTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function HourStats({ hour: h }: { hour: HourScore }) {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-muted">
      {h.solunarPeriod && (
        <span className="flex items-center gap-1.5">
          <Moon size={14} /> {h.solunarPeriod === 'major' ? 'Major period' : 'Minor period'}
        </span>
      )}
      {h.nearestTide && (
        <span>
          {h.nearestTide.type === 'high' ? 'High' : 'Low'} tide {fmtTime(h.nearestTide.time)}
        </span>
      )}
      <span className="flex items-center gap-1.5">
        <Wind size={14} /> {Math.round(h.windMph)} mph
      </span>
      {h.pressureMb > 0 && (
        <span className="flex items-center gap-1.5">
          <Gauge size={14} /> {Math.round(h.pressureMb)} mb {trendArrow[h.pressureTrend]}
        </span>
      )}
      {h.seaSurfaceTempF > 0 && (
        <span className="flex items-center gap-1.5">
          <Thermometer size={14} /> {Math.round(h.seaSurfaceTempF)}°F
        </span>
      )}
      {h.waveHeightFt > 0 && (
        <span className="flex items-center gap-1.5">
          <WavesIcon size={14} /> {h.waveHeightFt.toFixed(1)} ft
        </span>
      )}
    </div>
  );
}

export function HourlyDetail() {
  const { activeSpot } = useAppState();
  const { data, loading } = useConditions(activeSpot?.coords ?? null);
  const [searchParams] = useSearchParams();

  // Arriving from a specific day on the 7-Day Outlook passes ?date=YYYY-MM-DD
  // — parsed with an explicit local time-of-day (not toISOString/UTC) so the
  // day doesn't shift by a timezone offset. Without it, defaults to "next 24
  // hours from now" (the Verdict card's link), matching the original behavior.
  const dateParam = searchParams.get('date');
  const dayStart = dateParam ? new Date(`${dateParam}T00:00:00`) : undefined;

  const hours = useMemo(() => {
    const start = dateParam ? new Date(`${dateParam}T00:00:00`) : undefined;
    return data ? computeBiteTimeline(data, 1, 24, data.solunarWeek, start) : [];
  }, [data, dateParam]);

  const dayLabel = dayStart
    ? dayStart.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })
    : null;

  const bestScore = Math.max(...hours.map((h) => h.score));

  return (
    <div className="space-y-4">
      <PageHeader
        lead={dayStart ? 'Hour by hour' : 'Next 24 hours'}
        title={dayLabel ?? 'Hour by Hour'}
        backTo={dayStart ? '/outlook' : '/'}
      />
      <p className="text-sm text-ink-muted">{activeSpot?.name ?? 'Your spot'}. Tap a slower hour to see its details.</p>

      {!activeSpot && <Card className="text-sm text-ink-muted">No spot selected — pick one from the Spots tab.</Card>}
      {loading && !data && <Card className="text-sm text-ink-muted">Loading hourly conditions…</Card>}
      {activeSpot && !loading && !data && (
        <Card className="text-sm text-ink-muted">Conditions aren't available right now.</Card>
      )}

      <div className="space-y-2">
        {hours.map((h) => {
          const best = h.score === bestScore;
          if (h.score < WORTH_FISHING_SCORE && !best) {
            return (
              <details key={h.time.toISOString()} className="group rounded-2xl bg-surface px-4 pb-3 [&:not([open])]:pb-0">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 text-sm [&::-webkit-details-marker]:hidden">
                  <span className="w-20 font-semibold text-ink">{fmtTime(h.time)}</span>
                  <span className="flex-1 text-ink-muted">{h.label}</span>
                  <span className="text-ink">{h.score}</span>
                  <ChevronDown size={16} className="text-ink-muted group-open:rotate-180" />
                </summary>
                <HourStats hour={h} />
              </details>
            );
          }
          return (
            <div key={h.time.toISOString()} className={`rounded-card bg-surface p-4 ${best ? 'ring-2 ring-mint' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-base font-semibold text-ink">{fmtTime(h.time)}</span>
                {best ? (
                  <Chip className="bg-mint text-deep-950">Best · {h.label}</Chip>
                ) : (
                  <span className="text-sm text-ink-muted">{h.label}</span>
                )}
              </div>
              <div className="mt-3 flex items-center gap-4">
                <span className="w-14 shrink-0 text-4xl font-semibold leading-none text-ink">{h.score}</span>
                <div className="min-w-0 flex-1">
                  <SegmentMeter score={h.score} label={`Bite score at ${fmtTime(h.time)}`} />
                </div>
              </div>
              <HourStats hour={h} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
