import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, Clock, MapPin } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Spot } from '../types';
import type { Verdict } from '../lib/verdict';
import { SPOT_PHOTOS } from '../lib/spotPhotos';
import { Chip, SegmentMeter } from './ui';

const TITLE: Record<Verdict['label'], [string, string]> = {
  'Strong bite window': ['Strong', 'Bite Window'],
  'Good bite window': ['Good', 'Bite Window'],
  'Slow window expected': ['Slow', 'Window Expected'],
  'No data yet': ["Today's", 'Bite Forecast'],
};

function formatWindow({ start, end }: NonNullable<Verdict['window']>): string {
  const fmt = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return `${fmt(start)} – ${fmt(end)}`;
}

export function HomeHero({
  spots,
  activeSpot,
  onSelectSpot,
  verdict,
  loading,
  alerts,
}: {
  spots: Spot[];
  activeSpot: Spot;
  onSelectSpot: (id: string) => void;
  verdict: Verdict;
  loading: boolean;
  alerts: ReactNode;
}) {
  const [lead, title] = TITLE[verdict.label];
  const hasScore = verdict.label !== 'No data yet';

  return (
    // Negative margins cancel the page padding so the photo runs edge to edge
    // and up behind the transparent Home header.
    <section className="relative isolate -mx-4 -mt-4 flex min-h-[31rem] flex-col overflow-hidden rounded-b-[2rem] px-4 pb-4 pt-[calc(env(safe-area-inset-top)+4.75rem)]">
      <img src={SPOT_PHOTOS[activeSpot.type]} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-deep-950/75 via-deep-950/35 to-deep-950/90" />

      {alerts}

      <div className="relative mt-3 w-fit max-w-full">
        <MapPin size={16} className="pointer-events-none absolute left-3.5 z-10 top-1/2 -translate-y-1/2 text-accent" />
        {spots.length > 1 ? (
          <>
            <select
              aria-label="Fishing spot"
              value={activeSpot.id}
              onChange={(e) => onSelectSpot(e.target.value)}
              className="h-11 max-w-full appearance-none truncate rounded-full bg-deep-950/65 pl-9 pr-10 text-sm font-semibold text-ink backdrop-blur-md"
            >
              {spots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-3.5 z-10 top-1/2 -translate-y-1/2 text-ink" />
          </>
        ) : (
          <p className="flex h-11 items-center truncate rounded-full bg-deep-950/65 pl-9 pr-4 text-sm font-semibold text-ink backdrop-blur-md">
            {activeSpot.name}
          </p>
        )}
      </div>

      <div className="mt-auto pt-10">
        <h1 className="text-4xl leading-[1.1] tracking-tight text-ink">
          <span className="block font-light">{lead}</span>
          <span className="block font-bold">{title}</span>
        </h1>
        {verdict.window && (
          <Chip icon={<Clock size={14} />} className="mt-3 bg-deep-950/65 text-sm text-ink backdrop-blur-md">
            Best {verdict.window.tomorrow && 'tomorrow '}
            {formatWindow(verdict.window)}
          </Chip>
        )}

        {hasScore ? (
          <Link
            to="/hourly"
            className="mt-4 flex items-center gap-4 rounded-card bg-deep-950/75 p-4 text-ink backdrop-blur-md"
          >
            <span className="text-5xl font-semibold leading-none tracking-tight">{verdict.score}</span>
            <span className="min-w-0 flex-1">
              <span className="mb-2 block text-sm">Bite score · hour by hour</span>
              <SegmentMeter score={verdict.score} label="Bite score" />
            </span>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-deep-950">
              <ChevronRight size={20} />
            </span>
          </Link>
        ) : (
          <p className="mt-4 rounded-card bg-deep-950/75 p-4 text-sm text-ink backdrop-blur-md">
            {loading ? "Loading today's conditions…" : "Today's conditions aren't available right now."}
          </p>
        )}
      </div>
    </section>
  );
}
