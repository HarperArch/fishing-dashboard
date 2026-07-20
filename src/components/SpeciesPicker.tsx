import { SPECIES_LIST } from '../lib/speciesData';
import type { Species } from '../types';

export function SpeciesPicker({
  selected,
  onSelect,
}: {
  selected: Species | null;
  onSelect: (s: Species | null) => void;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
      <button
        onClick={() => onSelect(null)}
        className={`shrink-0 rounded-full border px-3 py-1.5 text-sm transition-colors ${
          selected === null
            ? 'border-teal-400 bg-teal-400/15 text-teal-300'
            : 'border-deep-700 text-sand-200/60 hover:border-deep-600'
        }`}
      >
        All species
      </button>
      {SPECIES_LIST.map((s) => (
        <button
          key={s.id}
          onClick={() => onSelect(s.id)}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-sm transition-colors whitespace-nowrap ${
            selected === s.id
              ? 'border-teal-400 bg-teal-400/15 text-teal-300'
              : 'border-deep-700 text-sand-200/60 hover:border-deep-600'
          }`}
        >
          {s.emoji} {s.commonName}
        </button>
      ))}
    </div>
  );
}
