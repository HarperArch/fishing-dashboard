import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, WifiOff } from 'lucide-react';
import { useAuthedFetch } from '../lib/useAuthedFetch';

interface RegulationEntry {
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

function matches(entry: RegulationEntry, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    entry.species.toLowerCase().includes(q) ||
    entry.category?.toLowerCase().includes(q) === true ||
    entry.aliases.some((a) => a.toLowerCase().includes(q))
  );
}

export function Regulations() {
  const authedFetch = useAuthedFetch();
  const [entries, setEntries] = useState<RegulationEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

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

  const filtered = useMemo(() => entries.filter((e) => matches(e, query)), [entries, query]);
  const asOf = entries[0]?.asOf;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-lg text-sand-200">Regulations Database</h1>
        <p className="text-xs text-sand-200/50 mt-0.5">
          {entries.length > 0 ? `${entries.length} species/rules` : 'Full Florida saltwater regulations'}
          {asOf ? ` — snapshot as of ${asOf}` : ''}. Always verify at myfwc.com before keeping a fish.
        </p>
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-sand-200/40" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search species…"
          className="w-full rounded-lg border border-deep-700 bg-deep-950 py-2 pl-9 pr-3 text-sm text-sand-200 placeholder:text-sand-200/30"
        />
      </div>

      <Link
        to="/reference"
        className="flex items-center gap-1.5 text-xs text-sand-200/50 hover:text-sand-200/80"
      >
        <WifiOff size={12} />
        No signal? Use the offline reference instead →
      </Link>

      {loading && <p className="text-sm text-sand-200/50">Loading regulations…</p>}
      {error && <p className="text-sm text-sun-400">{error}</p>}

      {!loading && !error && filtered.length === 0 && (
        <p className="text-center text-sm text-sand-200/40 py-6">No matches for "{query}".</p>
      )}

      <div className="space-y-2">
        {filtered.map((r) => (
          <div key={r.id} className="rounded-xl border border-deep-700 bg-deep-900/50 p-4 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="font-display text-base text-sand-200">{r.species}</p>
              {r.category && (
                <span className="shrink-0 rounded-full border border-deep-600 px-2 py-0.5 text-xs text-sand-200/50">
                  {r.category}
                </span>
              )}
            </div>
            <p className="text-sm text-sand-200/75">
              <span className="text-sand-200/50">Bag limit: </span>{r.bagLimit}
            </p>
            <p className="text-sm text-sand-200/75">
              <span className="text-sand-200/50">Size limit: </span>{r.sizeLimit}
            </p>
            <p className="text-sm text-sand-200/75">
              <span className="text-sand-200/50">Season: </span>{r.season}
            </p>
            {r.waters && (
              <p className="text-sm text-sand-200/75">
                <span className="text-sand-200/50">Waters: </span>{r.waters}
              </p>
            )}
            {r.regionalNotes && <p className="text-xs text-sun-400/90 pt-1">{r.regionalNotes}</p>}
            {r.gearNotes && <p className="text-xs text-sand-200/50 pt-1">{r.gearNotes}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
