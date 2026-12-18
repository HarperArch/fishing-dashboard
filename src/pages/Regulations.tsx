import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, WifiOff } from 'lucide-react';
import { useRegulations, matchesQuery } from '../lib/useRegulations';
import { RegSpecs } from '../components/RegSpecs';
import { Card, Chip, Notice, PageHeader } from '../components/ui';

export function Regulations() {
  const { entries, loading, error } = useRegulations();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => entries.filter((e) => matchesQuery(e, query)), [entries, query]);
  const asOf = entries[0]?.asOf;

  return (
    <div className="space-y-4">
      <PageHeader lead="Florida saltwater" title="Regulations" />

      <div className="relative">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          type="search"
          aria-label="Search species"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search species…"
          className="field pl-11"
        />
      </div>

      <Notice tone="warn">
        <p>
          <strong>Always verify at myfwc.com before keeping a fish.</strong>
          {asOf ? ` This is a snapshot as of ${asOf}.` : ''}
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          Covers Florida state waters only: 3 nautical miles out on the Atlantic coast, 9 on the Gulf coast. Federal
          waters beyond that have separate NOAA rules that aren't covered here.
        </p>
      </Notice>

      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p className="text-sm text-ink-muted">{entries.length > 0 && `${filtered.length} of ${entries.length} rules`}</p>
        <Link to="/reference" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent">
          <WifiOff size={16} /> Offline reference
        </Link>
      </div>

      {loading && <Card className="text-sm text-ink-muted">Loading regulations…</Card>}
      {error && <Notice tone="warn">{error}</Notice>}

      {!loading && !error && filtered.length === 0 && (
        <Card className="text-center text-sm text-ink-muted">No matches for "{query}".</Card>
      )}

      <div className="space-y-2">
        {filtered.map((r) => (
          <Card key={r.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="min-w-0 text-lg font-semibold text-ink [overflow-wrap:anywhere]">{r.species}</h2>
              {r.category && <Chip className="bg-surface-2 text-ink">{r.category}</Chip>}
            </div>
            <RegSpecs bagLimit={r.bagLimit} sizeLimit={r.sizeLimit} season={r.season} />
            {r.waters && (
              <p className="text-sm text-ink">
                <span className="text-ink-muted">Waters: </span>
                {r.waters}
              </p>
            )}
            {r.regionalNotes && <p className="text-sm text-coral">{r.regionalNotes}</p>}
            {r.gearNotes && <p className="text-sm text-ink-muted">{r.gearNotes}</p>}
          </Card>
        ))}
      </div>
    </div>
  );
}
