import { Check, X, MapPin } from 'lucide-react';
import type { Spot } from '../types';
import { SPOT_TYPES, type SpotFormValue } from '../lib/spotForm';

export function SpotForm({
  value,
  onChange,
  pickingOnMap,
  onStartPicking,
  onSave,
  onCancel,
  saving = false,
}: {
  value: SpotFormValue;
  onChange: (next: SpotFormValue) => void;
  pickingOnMap: boolean;
  onStartPicking: () => void;
  onSave: () => void;
  onCancel: () => void;
  saving?: boolean;
}) {
  const set = (patch: Partial<SpotFormValue>) => onChange({ ...value, ...patch });
  const hasLocation = value.lat.trim() !== '' && value.lon.trim() !== '';

  return (
    <div className="space-y-3">
      <input
        value={value.name}
        onChange={(e) => set({ name: e.target.value })}
        placeholder="Spot name"
        className="w-full rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
      />
      <select
        value={value.type}
        onChange={(e) => set({ type: e.target.value as Spot['type'] })}
        className="w-full rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200"
      >
        {SPOT_TYPES.map((t) => (
          <option key={t.value} value={t.value}>{t.label}</option>
        ))}
      </select>

      <button
        onClick={onStartPicking}
        className={`flex w-full items-center justify-center gap-2 rounded-xl border border-dashed py-3 text-sm transition-colors ${
          pickingOnMap
            ? 'border-teal-400 text-teal-300'
            : 'border-deep-600 text-sand-200/70 hover:border-teal-400 hover:text-teal-300'
        }`}
      >
        <MapPin size={16} />
        {pickingOnMap ? 'Tap the map above to set location…' : hasLocation ? 'Location set — tap to change' : 'Tap the map to set location'}
      </button>
      {hasLocation && !pickingOnMap && (
        <p className="text-center text-xs text-sand-200/40">
          📍 {parseFloat(value.lat).toFixed(4)}, {parseFloat(value.lon).toFixed(4)}
        </p>
      )}

      <details className="text-xs text-sand-200/50">
        <summary className="cursor-pointer select-none">Or enter coordinates manually</summary>
        <div className="mt-2 flex gap-2">
          <input
            value={value.lat}
            onChange={(e) => set({ lat: e.target.value })}
            placeholder="Latitude"
            inputMode="decimal"
            className="w-1/2 rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
          />
          <input
            value={value.lon}
            onChange={(e) => set({ lon: e.target.value })}
            placeholder="Longitude"
            inputMode="decimal"
            className="w-1/2 rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
          />
        </div>
      </details>

      <textarea
        value={value.notes}
        onChange={(e) => set({ notes: e.target.value })}
        placeholder="Notes — species caught here, best tide stage, access info…"
        rows={3}
        className="w-full rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
      />

      <div className="flex gap-2">
        <button
          onClick={onSave}
          disabled={saving}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-400 py-2 text-sm font-medium text-deep-950 disabled:opacity-50"
        >
          <Check size={16} /> {saving ? 'Saving…' : 'Save'}
        </button>
        <button
          onClick={onCancel}
          disabled={saving}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-deep-700 px-4 py-2 text-sm text-sand-200/70 disabled:opacity-50"
        >
          <X size={16} /> Cancel
        </button>
      </div>
    </div>
  );
}
