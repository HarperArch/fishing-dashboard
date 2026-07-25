import { useEffect, useState } from 'react';
import { useAuthedFetch } from './useAuthedFetch';

export function useGulfStream() {
  const authedFetch = useAuthedFetch();
  const [points, setPoints] = useState<[number, number][]>([]);
  const [asOf, setAsOf] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await authedFetch('/api/gulf-stream');
        if (!res.ok) throw new Error('Request failed');
        const data: { asOf: string | null; points: [number, number][] } = await res.json();
        if (!cancelled) {
          setPoints(data.points);
          setAsOf(data.asOf);
        }
      } catch {
        if (!cancelled) setError("Couldn't load the Gulf Stream position.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authedFetch]);

  return { points, asOf, loading, error };
}
