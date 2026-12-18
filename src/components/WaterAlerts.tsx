import { useEffect, useState } from 'react';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { fetchActiveAlerts, isMarineRelevant, type WeatherAlert } from '../lib/api/nwsAlerts';
import type { Coordinates } from '../types';

export function WeatherAlerts({ coords }: { coords: Coordinates | null }) {
  const [alerts, setAlerts] = useState<WeatherAlert[]>([]);

  useEffect(() => {
    if (!coords) return;
    let cancelled = false;
    fetchActiveAlerts(coords.lat, coords.lon)
      .then((all) => {
        if (!cancelled) setAlerts(all.filter(isMarineRelevant));
      })
      .catch(() => {
        if (!cancelled) setAlerts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [coords?.lat, coords?.lon]);

  if (alerts.length === 0) return null;

  return (
    <div className="space-y-2">
      {alerts.map((a) => (
        <a
          key={a.id}
          href={a.url}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-2xl bg-coral px-4 py-3 text-sm font-semibold text-deep-950"
        >
          <AlertTriangle size={18} className="shrink-0" />
          <span className="flex-1">{a.headline}</span>
          <ExternalLink size={14} className="shrink-0" />
        </a>
      ))}
    </div>
  );
}

export function RedTideLink() {
  return (
    <a
      href="https://myfwc.com/research/redtide/statewide/"
      target="_blank"
      rel="noreferrer"
      className="flex min-h-14 items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-sm text-ink"
    >
      <span className="flex-1">Check red tide and algal bloom status (FWC)</span>
      <ExternalLink size={16} className="shrink-0 text-accent" />
    </a>
  );
}
