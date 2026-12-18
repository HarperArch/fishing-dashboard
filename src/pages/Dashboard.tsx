import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { useConditions } from '../lib/useConditions';
import { computeVerdict } from '../lib/verdict';
import { computeWeeklyOutlook } from '../lib/weeklyOutlook';
import { HomeHero } from '../components/HomeHero';
import { VerdictReasons } from '../components/VerdictReasons';
import { TideChart } from '../components/TideChart';
import { CurrentChart } from '../components/CurrentChart';
import { ConditionsGrid, GlanceTiles } from '../components/ConditionsGrid';
import { RedTideLink, WeatherAlerts } from '../components/WaterAlerts';
import { SpeciesPicker } from '../components/SpeciesPicker';
import { Card } from '../components/ui';

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex min-h-11 items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function ErrorNote({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-xs text-coral">{children}</p>;
}

export function Dashboard() {
  const { spots, activeSpot, setActiveSpotId, selectedSpecies, setSelectedSpecies } = useAppState();
  const { data, loading, errors } = useConditions(activeSpot?.coords ?? null);
  const verdict = computeVerdict(data);
  const weeklyOutlook = useMemo(() => (data ? computeWeeklyOutlook(data) : []), [data]);

  if (!activeSpot) {
    return (
      <Card className="space-y-4 p-6 text-center">
        <p className="text-ink">No spots saved yet.</p>
        <Link
          to="/spots/new"
          className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-semibold text-deep-950"
        >
          Add your first spot
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <HomeHero
        spots={spots}
        activeSpot={activeSpot}
        onSelectSpot={setActiveSpotId}
        verdict={verdict}
        loading={loading}
        alerts={<WeatherAlerts coords={activeSpot.coords} />}
      />

      {data && (
        <>
          <GlanceTiles snapshot={data} />
          <VerdictReasons reasons={verdict.reasons} />

          <Section
            title="7-Day Outlook"
            action={
              <Link to="/outlook" className="flex min-h-11 items-center gap-1 text-sm font-semibold text-accent">
                See all <ChevronRight size={16} />
              </Link>
            }
          >
            <Link to="/outlook" className="block rounded-card bg-surface p-4">
              <div className="grid grid-cols-7 gap-2">
                {weeklyOutlook.map((d) => (
                  <div key={d.date.toISOString()} className="text-center">
                    <p className="text-sm font-semibold text-ink">{d.score}</p>
                    <div className="mx-auto mt-1.5 flex h-16 w-full max-w-8 items-end overflow-hidden rounded-lg bg-white/10">
                      <div
                        className={`w-full rounded-lg ${d.score >= 65 ? 'bg-mint' : 'bg-teal-400/60'}`}
                        style={{ height: `${Math.max(6, d.score)}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-ink-muted">{d.date.toLocaleDateString([], { weekday: 'short' })}</p>
                  </div>
                ))}
              </div>
            </Link>
            <p className="mt-2 text-xs text-ink-muted">
              Less certain the further out you go.{' '}
              <Link to="/help#scoring" className="text-accent underline">
                How scores work
              </Link>
            </p>
          </Section>

          <Section title="Tide">
            <Card>
              <TideChart tides={data.tides} />
              {errors.tides && <ErrorNote>Tide station unavailable: {errors.tides}</ErrorNote>}
              {data.tideStation && (
                <p className="mt-2 text-xs text-ink-muted">
                  Nearest NOAA station: {data.tideStation.name} ({data.tideStationDistanceMiles?.toFixed(1)} mi)
                </p>
              )}
            </Card>
          </Section>

          <Section title="Current">
            <Card>
              <CurrentChart currents={data.currents} />
              {errors.currents && <ErrorNote>Current station unavailable: {errors.currents}</ErrorNote>}
              {data.currentStation && (
                <p className="mt-2 text-xs text-ink-muted">
                  Nearest NOAA station: {data.currentStation.name} ({data.currentStationDistanceMiles?.toFixed(1)} mi)
                </p>
              )}
            </Card>
          </Section>

          <Section title="Conditions">
            <ConditionsGrid snapshot={data} />
            {errors.marine && <ErrorNote>Marine data unavailable: {errors.marine}</ErrorNote>}
          </Section>
        </>
      )}

      {errors.weather && <ErrorNote>Weather data unavailable: {errors.weather}</ErrorNote>}

      <Section title="Target Species">
        <SpeciesPicker selectedId={selectedSpecies} onSelect={setSelectedSpecies} />
      </Section>

      <RedTideLink />
    </div>
  );
}
