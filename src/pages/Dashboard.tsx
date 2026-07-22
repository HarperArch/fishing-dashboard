import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, MapPin, ChevronRight, Search } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { useConditions } from '../lib/useConditions';
import { computeVerdict } from '../lib/verdict';
import { computeBiteTimeline } from '../lib/biteTimeline';
import { VerdictWidget } from '../components/VerdictWidget';
import { TideChart } from '../components/TideChart';
import { ConditionsGrid } from '../components/ConditionsGrid';
import { BiteTimeline } from '../components/BiteTimeline';
import { WaterQualityBanner } from '../components/WaterQualityBanner';
import { SpeciesPicker } from '../components/SpeciesPicker';
import { getSpeciesInfo } from '../lib/speciesData';

export function Dashboard() {
  const { spots, activeSpot, setActiveSpotId, selectedSpecies, setSelectedSpecies } = useAppState();
  const { data, loading, errors } = useConditions(activeSpot?.coords ?? null);
  const verdict = computeVerdict(data);
  const biteTimeline = useMemo(() => (data ? computeBiteTimeline(data) : []), [data]);
  const speciesInfo = selectedSpecies ? getSpeciesInfo(selectedSpecies) : null;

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
            <h2 className="text-sm uppercase tracking-wide text-sand-200/50 mb-1">Bite Forecast</h2>
            <p className="text-xs text-sand-200/40 mb-2">Predicted bite quality for the next several hours, based on tide, solunar timing, pressure, and wind.</p>
            <BiteTimeline hours={biteTimeline} />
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
            <h2 className="text-sm uppercase tracking-wide text-sand-200/50 mb-2">Conditions</h2>
            <ConditionsGrid snapshot={data} />
            {errors.weather && <p className="text-xs text-sun-400 mt-2">Weather data unavailable: {errors.weather}</p>}
            {errors.marine && <p className="text-xs text-sun-400 mt-2">Marine data unavailable: {errors.marine}</p>}
          </section>
        </>
      )}

      <section>
        <h2 className="text-sm uppercase tracking-wide text-sand-200/50 mb-2">Target Species</h2>
        <SpeciesPicker selected={selectedSpecies} onSelect={setSelectedSpecies} />
        {speciesInfo && (
          <div className="mt-3 rounded-xl border border-deep-700 bg-deep-900/50 p-4 space-y-2 text-sm text-sand-200/75">
            <p className="font-display text-base text-sand-200">
              {speciesInfo.emoji} {speciesInfo.commonName}
            </p>
            <p>{speciesInfo.behavior}</p>
            <p><span className="text-sand-200/50">Best tides: </span>{speciesInfo.bestTides}</p>
            <p><span className="text-sand-200/50">Go-to baits: </span>{speciesInfo.goToBaits}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
              <Link to="/chat" className="text-teal-300 underline text-sm">
                Ask about size/bag limits, season, or technique →
              </Link>
              <Link to="/regulations" className="text-teal-300 underline text-sm">
                Search the regulations database →
              </Link>
              <Link to="/reference" className="text-sand-200/50 underline text-sm">
                Offline reference (no signal)
              </Link>
            </div>
          </div>
        )}
      </section>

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
