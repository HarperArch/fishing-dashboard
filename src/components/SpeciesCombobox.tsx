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
        className="flex w-full items-center justify-between rounded-lg border border-teal-400/60 bg-teal-400/10 px-3 py-2 text-sm text-teal-300"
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
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-sand-200/40" />
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={loading ? 'Loading species…' : (placeholder ?? 'Search species…')}
        className="w-full rounded-lg border border-deep-700 bg-deep-950 py-2 pl-9 pr-3 text-sm text-sand-200 placeholder:text-sand-200/30"
      />
      {open && (
        <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-deep-700 bg-deep-900 shadow-lg">
          {filtered.length === 0 && <p className="px-3 py-2 text-sm text-sand-200/40">No matches.</p>}
          {filtered.slice(0, 100).map((e) => (
            <button
              key={e.id}
              onMouseDown={(ev) => ev.preventDefault()}
              onClick={() => {
                onSelect(e.id);
                setQuery('');
                setOpen(false);
              }}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-sand-200 hover:bg-deep-800"
            >
              <span>{e.species}</span>
              {e.category && <span className="text-xs text-sand-200/40 shrink-0 pl-2">{e.category}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
