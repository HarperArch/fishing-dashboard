import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Wind, Gauge, Thermometer, Waves as WavesIcon, Moon } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { useConditions } from '../lib/useConditions';
import { computeBiteTimeline, type HourScore } from '../lib/biteTimeline';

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

const trendArrow: Record<HourScore['pressureTrend'], string> = { rising: '↑', falling: '↓', steady: '→' };

function fmtTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function HourlyDetail() {
  const { activeSpot } = useAppState();
  const { data, loading } = useConditions(activeSpot?.coords ?? null);
  const hours = useMemo(() => (data ? computeBiteTimeline(data, 1, 24) : []), [data]);

  return (
    <div className="space-y-4">
      <Link to="/" className="flex items-center gap-1 text-sm text-sand-200/60 hover:text-sand-200">
        <ChevronLeft size={16} /> Back to Dashboard
      </Link>

      <div>
        <h1 className="font-display text-lg text-sand-200">Hour-by-Hour</h1>
        <p className="text-xs text-sand-200/50 mt-0.5">
          Next 24 hours at {activeSpot?.name ?? 'your spot'} — same signals as the daily score, broken out hour by hour.
        </p>
      </div>

      {!activeSpot && <p className="text-sm text-sand-200/50">No spot selected — pick one from the Spots tab.</p>}
      {loading && !data && <p className="text-sm text-sand-200/50">Loading hourly conditions…</p>}

      <div className="space-y-2">
        {hours.map((h, i) => (
          <div key={i} className={`rounded-xl border p-3 ${CARD_STYLE[h.label]}`}>
            <div className="flex items-center justify-between">
              <span className="font-display text-sm text-sand-200">{fmtTime(h.time)}</span>
              <span className={`text-xs font-medium ${LABEL_COLOR[h.label]}`}>
                {h.label} · {h.score}%
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-sand-200/70">
              {h.solunarPeriod && (
                <span className="flex items-center gap-1">
                  <Moon size={12} /> {h.solunarPeriod === 'major' ? 'Major period' : 'Minor period'}
                </span>
              )}
              {h.nearestTide && (
                <span>
                  {h.nearestTide.type === 'high' ? 'High' : 'Low'} tide {fmtTime(h.nearestTide.time)}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Wind size={12} /> {Math.round(h.windMph)} mph
              </span>
              {h.pressureMb > 0 && (
                <span className="flex items-center gap-1">
                  <Gauge size={12} /> {Math.round(h.pressureMb)} mb {trendArrow[h.pressureTrend]}
                </span>
              )}
              {h.seaSurfaceTempF > 0 && (
                <span className="flex items-center gap-1">
                  <Thermometer size={12} /> {Math.round(h.seaSurfaceTempF)}°F
                </span>
              )}
              {h.waveHeightFt > 0 && (
                <span className="flex items-center gap-1">
                  <WavesIcon size={12} /> {h.waveHeightFt.toFixed(1)} ft
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
