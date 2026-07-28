import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, MapPin, ChevronRight, Search } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { useConditions } from '../lib/useConditions';
import { computeVerdict } from '../lib/verdict';
import { computeWeeklyOutlook } from '../lib/weeklyOutlook';
import type { HourScore } from '../lib/biteTimeline';
import { VerdictWidget } from '../components/VerdictWidget';
import { TideChart } from '../components/TideChart';
import { CurrentChart } from '../components/CurrentChart';
import { ConditionsGrid } from '../components/ConditionsGrid';
import { WaterQualityBanner } from '../components/WaterQualityBanner';
import { SpeciesPicker } from '../components/SpeciesPicker';

const DAY_BAR_COLOR: Record<HourScore['label'], string> = {
  Excellent: 'bg-gradient-to-r from-teal-400 to-teal-300',
  'Very Good': 'bg-teal-400/70',
  Good: 'bg-sun-400',
  Fair: 'bg-sun-500/60',
  Poor: 'bg-deep-600',
};

export function Dashboard() {
  const { spots, activeSpot, setActiveSpotId, selectedSpecies, setSelectedSpecies } = useAppState();
  const { data, loading, errors } = useConditions(activeSpot?.coords ?? null);
  const verdict = computeVerdict(data);
  const weeklyOutlook = useMemo(() => (data ? computeWeeklyOutlook(data) : []), [data]);

  if (!activeSpot) {
    return (
      <div className="rounded-xl border border-deep-700 bg-deep-900/50 p-6 text-center text-sand-200/70">
        <p className="mb-3">No spots saved yet.</p>
        <Link to="/spots/new" className="text-teal-300 underline">
          Add your first spot
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <MapPin size={16} className="text-teal-400 shrink-0" />
        {spots.length > 1 ? (
          <select
            value={activeSpot.id}
            onChange={(e) => setActiveSpotId(e.target.value)}
            className="flex-1 rounded-lg border border-deep-700 bg-deep-900 px-2 py-1.5 text-sm text-sand-200"
          >
            {spots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-sm text-sand-200/80">{activeSpot.name}</span>
        )}
      </div>

      <WaterQualityBanner coords={activeSpot.coords} />

      {loading && !data && <p className="text-sm text-sand-200/50">Loading today's conditions…</p>}

      {data && (
        <>
          <Link to="/hourly" className="block group">
            <VerdictWidget verdict={verdict} />
            <p className="mt-1.5 flex items-center gap-1 text-xs text-sand-200/40 group-hover:text-sand-200/60">
              Tap for hour-by-hour detail <ChevronRight size={12} />
            </p>
          </Link>

          <section>
            <h2 className="text-sm uppercase tracking-wide text-sand-200/50 mb-1">7-Day Outlook</h2>
            <p className="text-xs text-sand-200/40 mb-0.5">Bite forecast projected across the week — accuracy drops the further out you go.</p>
            <Link to="/help#scoring" className="text-xs text-teal-300/80 underline">
              How is this calculated?
            </Link>
            <Link to="/outlook" className="mt-2 block group">
              <div className="grid grid-cols-7 gap-1.5">
                {weeklyOutlook.map((d, i) => (
                  <div
                    key={i}
                    className={`rounded-xl border px-1 py-2 text-center ${
                      d.label === 'Excellent'
                        ? 'border-teal-300/35 bg-gradient-to-br from-teal-400/15 to-teal-300/5'
                        : 'border-deep-700 bg-deep-900/40'
                    }`}
                  >
                    <p className="text-xs text-sand-200/50">{d.date.toLocaleDateString([], { weekday: 'short' }).slice(0, 2)}</p>
                    <p className="font-display text-sm text-sand-200 mt-1">{d.score}%</p>
                    <div className="h-1 rounded-full bg-deep-950/60 mt-1.5 overflow-hidden">
                      <div className={`h-full rounded-full ${DAY_BAR_COLOR[d.label]}`} style={{ width: `${Math.max(6, d.score)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-1.5 flex items-center gap-1 text-xs text-sand-200/40 group-hover:text-sand-200/60">
                Tap for the full 7-day outlook <ChevronRight size={12} />
              </p>
            </Link>
          </section>

          <section>
            <h2 className="text-sm uppercase tracking-wide text-sand-200/50 mb-2">Target Species</h2>
            <SpeciesPicker selectedId={selectedSpecies} onSelect={setSelectedSpecies} />
          </section>

          <section>
            <h2 className="text-sm uppercase tracking-wide text-sand-200/50 mb-2">Tide</h2>
            <div className="rounded-xl border border-deep-700 bg-deep-900/50 p-3.5">
              <TideChart tides={data.tides} />
              {errors.tides && <p className="text-xs text-sun-400 mt-2">Tide station unavailable: {errors.tides}</p>}
              {data.tideStation && (
                <p className="text-xs text-sand-200/40 mt-2">
                  Nearest NOAA station: {data.tideStation.name} ({data.tideStationDistanceMiles?.toFixed(1)} mi)
                </p>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-sm uppercase tracking-wide text-sand-200/50 mb-2">Current</h2>
            <div className="rounded-xl border border-deep-700 bg-deep-900/50 p-3.5">
              <CurrentChart currents={data.currents} />
              {errors.currents && <p className="text-xs text-sun-400 mt-2">Current station unavailable: {errors.currents}</p>}
              {data.currentStation && (
                <p className="text-xs text-sand-200/40 mt-2">
                  Nearest NOAA station: {data.currentStation.name} ({data.currentStationDistanceMiles?.toFixed(1)} mi)
                </p>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-sm uppercase tracking-wide text-sand-200/50 mb-2">Conditions</h2>
            <ConditionsGrid snapshot={data} />
            {errors.weather && <p className="text-xs text-sun-400 mt-2">Weather data unavailable: {errors.weather}</p>}
            {errors.marine && <p className="text-xs text-sun-400 mt-2">Marine data unavailable: {errors.marine}</p>}
          </section>
        </>
      )}

      <Link
        to="/regulations"
        className="flex items-center gap-2 rounded-xl border border-deep-700 bg-deep-900/50 px-4 py-3 text-sm text-sand-200/80 hover:border-deep-600"
      >
        <span className="flex-1">Browse the full regulations database</span>
        <Search size={14} className="text-teal-400" />
      </Link>

      <Link
        to="/reports"
        className="flex items-center gap-2 rounded-xl border border-deep-700 bg-deep-900/50 px-4 py-3 text-sm text-sand-200/80 hover:border-deep-600"
      >
        <span className="flex-1">Browse real fishing reports</span>
        <ExternalLink size={14} className="text-teal-400" />
      </Link>
    </div>
  );
}
