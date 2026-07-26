import { Link } from 'react-router-dom';
import { useRegulations } from '../lib/useRegulations';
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
        <div className="rounded-xl border border-deep-700 bg-deep-900/50 p-4 space-y-1.5 text-sm text-sand-200/75">
          <p className="font-display text-base text-sand-200">{selected.species}</p>
          <p><span className="text-sand-200/50">Bag limit: </span>{selected.bagLimit}</p>
          <p><span className="text-sand-200/50">Size limit: </span>{selected.sizeLimit}</p>
          <p><span className="text-sand-200/50">Season: </span>{selected.season}</p>
          {selected.waters && <p><span className="text-sand-200/50">Waters: </span>{selected.waters}</p>}
          {selected.regionalNotes && <p className="text-xs text-sun-400/90">{selected.regionalNotes}</p>}
          <p className="text-xs text-sand-200/40">
            Florida state waters only (3 nm Atlantic / 9 nm Gulf) — federal water isn't covered here.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
            <Link
              to={`/chat?q=${encodeURIComponent(`What are the current Florida regulations for ${selected.species}?`)}`}
              className="text-teal-300 underline text-sm"
            >
              Confirm current regs in Chat →
            </Link>
            <Link to="/reference" className="text-sand-200/50 underline text-sm">
              Offline reference (no signal)
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
