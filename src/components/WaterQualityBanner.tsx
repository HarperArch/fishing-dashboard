import { useEffect, useState } from 'react';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { fetchActiveAlerts, isMarineRelevant, type WeatherAlert } from '../lib/api/nwsAlerts';
import type { Coordinates } from '../types';

export function WaterQualityBanner({ coords }: { coords: Coordinates | null }) {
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

  return (
    <div className="space-y-2">
      {alerts.map((a) => (
        <a
          key={a.id}
          href={a.url}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 rounded-xl border border-sun-500/50 bg-sun-500/10 px-4 py-3 text-sm text-sun-400"
        >
          <AlertTriangle size={18} className="shrink-0" />
          <span className="flex-1">{a.headline}</span>
          <ExternalLink size={14} className="shrink-0" />
        </a>
      ))}

      <a
        href="https://myfwc.com/research/redtide/statewide/"
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-2 rounded-xl border border-deep-700 bg-deep-900/60 px-4 py-3 text-sm text-sand-200/75 hover:border-deep-600"
      >
        <span className="flex-1">Check current red tide / algal bloom status (FWC)</span>
        <ExternalLink size={14} className="shrink-0 text-teal-400" />
      </a>
    </div>
  );
}
