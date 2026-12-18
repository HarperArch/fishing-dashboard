import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { useRegulations, matchesQuery } from '../lib/useRegulations';

export function SpeciesCombobox({
  selectedId,
  onSelect,
  placeholder,
}: {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  placeholder?: string;
}) {
  const { entries, loading } = useRegulations();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const selected = entries.find((e) => e.id === selectedId) ?? null;
  const filtered = entries.filter((e) => matchesQuery(e, query));

  if (selected && !open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between min-h-11 rounded-2xl bg-accent/15 px-4 text-sm font-semibold text-accent"
      >
        <span>{selected.species}</span>
        <X
          size={15}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(null);
          }}
        />
      </button>
    );
  }

  return (
    <div className="relative">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={loading ? 'Loading species…' : (placeholder ?? 'Search species…')}
        className="w-full min-h-11 rounded-2xl bg-surface-2 py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted"
      />
      {open && (
        <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-2xl bg-surface-2 shadow-lg ring-1 ring-white/15">
          {filtered.length === 0 && <p className="px-3 py-2 text-sm text-ink-muted">No matches.</p>}
          {filtered.slice(0, 100).map((e) => (
            <button
              key={e.id}
              onMouseDown={(ev) => ev.preventDefault()}
              onClick={() => {
                onSelect(e.id);
                setQuery('');
                setOpen(false);
              }}
              className="flex w-full items-center justify-between min-h-11 px-3 py-2 text-left text-sm text-ink hover:bg-surface"
            >
              <span>{e.species}</span>
              {e.category && <span className="text-xs text-ink-muted shrink-0 pl-2">{e.category}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
