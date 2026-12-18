import { useEffect, useState } from 'react';
import type { Coordinates } from '../types';
import { useAuthedFetch } from './useAuthedFetch';

export interface RegionReport {
  id: string;
  name: string;
  summary: string;
  catches: {
    species: string;
    detail: string;
    reportedOn: string;
    sources: { title: string; url: string }[];
  }[];
  generatedAt: string;
}

interface FishingReports {
  spotRegion: { id: string; name: string } | null;
  reports: RegionReport[];
}

export function useFishingReports(coords: Coordinates | null) {
  const authedFetch = useAuthedFetch();
  const [data, setData] = useState<FishingReports | null>(null);
  const [error, setError] = useState(false);
  const query = coords ? `?lat=${coords.lat}&lon=${coords.lon}` : '';

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setError(false);
      try {
        const res = await authedFetch(`/api/fishing-reports${query}`);
        if (!res.ok) throw new Error('Request failed');
        const json: FishingReports = await res.json();
        if (!cancelled) setData(json);
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authedFetch, query]);

  return { data, error };
}
