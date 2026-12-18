import { Link } from 'react-router-dom';
import { useRegulations } from '../lib/useRegulations';
import { RegSpecs } from './RegSpecs';
import { SpeciesCombobox } from './SpeciesCombobox';

export function SpeciesPicker({
  selectedId,
  onSelect,
}: {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const { entries } = useRegulations();
  const selected = entries.find((e) => e.id === selectedId) ?? null;

  return (
    <div className="space-y-2">
      <SpeciesCombobox selectedId={selectedId} onSelect={onSelect} />

      {selected && (
        <div className="rounded-card bg-surface space-y-3 p-4 text-sm text-ink">
          <p className="text-base font-semibold text-ink">{selected.species}</p>
          <RegSpecs bagLimit={selected.bagLimit} sizeLimit={selected.sizeLimit} season={selected.season} />
          {selected.waters && <p><span className="text-ink-muted">Waters: </span>{selected.waters}</p>}
          {selected.regionalNotes && <p className="text-xs text-coral">{selected.regionalNotes}</p>}
          <p className="text-xs text-ink-muted">
            Florida state waters only (3 nm Atlantic / 9 nm Gulf) — federal water isn't covered here.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
            <Link
              to={`/chat?q=${encodeURIComponent(`What are the current Florida regulations for ${selected.species}?`)}`}
              className="inline-flex min-h-11 items-center text-sm text-accent underline"
            >
              Confirm current regs in Chat →
            </Link>
            <Link to="/reference" className="inline-flex min-h-11 items-center text-sm text-ink-muted underline">
              Offline reference (no signal)
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
