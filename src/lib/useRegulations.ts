import { useEffect, useState } from 'react';
import { useAuthedFetch } from './useAuthedFetch';

export interface RegulationEntry {
  id: string;
  species: string;
  aliases: string[];
  category?: string;
  bagLimit: string;
  sizeLimit: string;
  season: string;
  gearNotes?: string;
  regionalNotes?: string;
  waters?: string;
  sourcePage: number;
  sourceDocument: string;
  asOf?: string;
}

export function matchesQuery(entry: RegulationEntry, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    entry.species.toLowerCase().includes(q) ||
    entry.category?.toLowerCase().includes(q) === true ||
    entry.aliases.some((a) => a.toLowerCase().includes(q))
  );
}

export function useRegulations() {
  const authedFetch = useAuthedFetch();
  const [entries, setEntries] = useState<RegulationEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await authedFetch('/api/regulations');
        if (!res.ok) throw new Error('Request failed');
        const data: RegulationEntry[] = await res.json();
        if (!cancelled) setEntries(data);
      } catch {
        if (!cancelled) setError("Couldn't load the regulations database. Check your connection and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authedFetch]);

  return { entries, loading, error };
}
