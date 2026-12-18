import { Check, X, MapPin } from 'lucide-react';
import type { Spot } from '../types';
import { Button, Field } from './ui';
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
    <div className="space-y-4">
      <Field label="Spot name">
        <input value={value.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. North jetty" className="field" />
      </Field>
      <Field label="Type">
        <select value={value.type} onChange={(e) => set({ type: e.target.value as Spot['type'] })} className="field">
          {SPOT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </Field>

      <div className="space-y-2">
        <Button
          variant="secondary"
          onClick={onStartPicking}
          className={`w-full ${pickingOnMap ? 'text-accent ring-2 ring-accent' : ''}`}
        >
          <MapPin size={16} />
          {pickingOnMap ? 'Tap the map above to set location…' : hasLocation ? 'Location set — tap to change' : 'Tap the map to set location'}
        </Button>
        {hasLocation && !pickingOnMap && (
          <p className="text-center text-xs text-ink-muted">
            {parseFloat(value.lat).toFixed(4)}, {parseFloat(value.lon).toFixed(4)}
          </p>
        )}
        <details className="text-sm text-ink-muted">
          <summary className="flex min-h-11 cursor-pointer select-none items-center underline">Or enter coordinates manually</summary>
          <div className="flex gap-2">
            <Field label="Latitude">
              <input value={value.lat} onChange={(e) => set({ lat: e.target.value })} inputMode="decimal" className="field" />
            </Field>
            <Field label="Longitude">
              <input value={value.lon} onChange={(e) => set({ lon: e.target.value })} inputMode="decimal" className="field" />
            </Field>
          </div>
        </details>
      </div>

      <Field label="Notes">
        <textarea
          value={value.notes}
          onChange={(e) => set({ notes: e.target.value })}
          placeholder="Species caught here, best tide stage, access info…"
          rows={3}
          className="field"
        />
      </Field>

      <div className="flex gap-2">
        <Button onClick={onSave} disabled={saving} className="flex-1">
          <Check size={16} /> {saving ? 'Saving…' : 'Save'}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          <X size={16} /> Cancel
        </Button>
      </div>
    </div>
  );
}
