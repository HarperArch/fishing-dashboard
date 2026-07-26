import { useEffect, useState } from 'react';
import { useAuthedFetch } from './useAuthedFetch';

export interface Buoy {
  id: string;
  lat: number;
  lon: number;
  time: string;
  windDirDeg: number | null;
  windSpeedMs: number | null;
  windGustMs: number | null;
  waveHeightM: number | null;
  dominantPeriodS: number | null;
  avgPeriodS: number | null;
  pressureHpa: number | null;
  airTempC: number | null;
  waterTempC: number | null;
}

export function useBuoys() {
  const authedFetch = useAuthedFetch();
  const [buoys, setBuoys] = useState<Buoy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await authedFetch('/api/buoys');
        if (!res.ok) throw new Error('Request failed');
        const data: Buoy[] = await res.json();
        if (!cancelled) setBuoys(data);
      } catch {
        if (!cancelled) setError("Couldn't load buoy data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authedFetch]);

  return { buoys, loading, error };
}
