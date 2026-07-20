import { useState } from 'react';
import { Plus, Trash2, Pencil, Check, X, MapPin } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { SpotsMap } from '../components/SpotsMap';
import type { Spot } from '../types';

const SPOT_TYPES: { value: Spot['type']; label: string }[] = [
  { value: 'jetty', label: 'Jetty' },
  { value: 'dock', label: 'Dock' },
  { value: 'surf', label: 'Surf break' },
  { value: 'flats', label: 'Flats' },
  { value: 'inlet', label: 'Inlet/Pass' },
  { value: 'bridge', label: 'Bridge' },
  { value: 'other', label: 'Other' },
];

interface FormState {
  name: string;
  type: Spot['type'];
  lat: string;
  lon: string;
  notes: string;
}

const EMPTY_FORM: FormState = { name: '', type: 'dock', lat: '', lon: '', notes: '' };

export function Spots() {
  const { spots, addSpot, updateSpot, removeSpot, activeSpotId, setActiveSpotId } = useAppState();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [pickingOnMap, setPickingOnMap] = useState(false);

  const startAdd = () => {
    setForm(EMPTY_FORM);
    setAdding(true);
    setEditingId(null);
  };

  const startEdit = (spot: Spot) => {
    setForm({
      name: spot.name,
      type: spot.type,
      lat: String(spot.coords.lat),
      lon: String(spot.coords.lon),
      notes: spot.notes,
    });
    setEditingId(spot.id);
    setAdding(false);
  };

  const cancel = () => {
    setAdding(false);
    setEditingId(null);
    setPickingOnMap(false);
  };

  const save = () => {
    const lat = parseFloat(form.lat);
    const lon = parseFloat(form.lon);
    if (!form.name.trim() || Number.isNaN(lat) || Number.isNaN(lon)) return;

    if (editingId) {
      updateSpot(editingId, { name: form.name.trim(), type: form.type, coords: { lat, lon }, notes: form.notes });
    } else {
      addSpot({ name: form.name.trim(), type: form.type, coords: { lat, lon }, notes: form.notes });
    }
    cancel();
  };

  const formOpen = adding || editingId !== null;

  return (
    <div className="space-y-4">
      <SpotsMap
        spots={spots}
        activeSpotId={activeSpotId}
        onSelect={setActiveSpotId}
        pickMode={pickingOnMap}
        onPick={(lat, lon) => {
          setForm((f) => ({ ...f, lat: lat.toFixed(5), lon: lon.toFixed(5) }));
          setPickingOnMap(false);
        }}
      />

      {!formOpen && (
        <button
          onClick={startAdd}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-deep-600 py-3 text-sm text-teal-300 hover:border-teal-400"
        >
          <Plus size={16} /> Add a spot
        </button>
      )}

      {formOpen && (
        <div className="rounded-xl border border-deep-700 bg-deep-900/60 p-4 space-y-3">
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Spot name"
            className="w-full rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
          />
          <select
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as Spot['type'] }))}
            className="w-full rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200"
          >
            {SPOT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              value={form.lat}
              onChange={(e) => setForm((f) => ({ ...f, lat: e.target.value }))}
              placeholder="Latitude"
              inputMode="decimal"
              className="w-1/2 rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
            />
            <input
              value={form.lon}
              onChange={(e) => setForm((f) => ({ ...f, lon: e.target.value }))}
              placeholder="Longitude"
              inputMode="decimal"
              className="w-1/2 rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
            />
          </div>
          <button
            onClick={() => setPickingOnMap((p) => !p)}
            className={`flex items-center gap-1.5 text-xs ${pickingOnMap ? 'text-teal-300' : 'text-sand-200/50'}`}
          >
            <MapPin size={13} /> {pickingOnMap ? 'Tap the map to set coordinates…' : 'Or tap the map to pick a location'}
          </button>
          <textarea
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Notes — species caught here, best tide stage, access info…"
            rows={3}
            className="w-full rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
          />
          <div className="flex gap-2">
            <button onClick={save} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-400 py-2 text-sm font-medium text-deep-950">
              <Check size={16} /> Save
            </button>
            <button onClick={cancel} className="flex items-center justify-center gap-1.5 rounded-lg border border-deep-700 px-4 py-2 text-sm text-sand-200/70">
              <X size={16} /> Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {spots.map((s) => (
          <div
            key={s.id}
            onClick={() => setActiveSpotId(s.id)}
            className={`rounded-xl border p-4 cursor-pointer transition-colors ${
              s.id === activeSpotId ? 'border-teal-400/60 bg-teal-400/5' : 'border-deep-700 bg-deep-900/40'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-base text-sand-200">{s.name}</p>
                <p className="text-xs text-sand-200/50 capitalize">{s.type} · {s.coords.lat.toFixed(4)}, {s.coords.lon.toFixed(4)}</p>
              </div>
              <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => startEdit(s)} className="rounded-lg p-1.5 text-sand-200/50 hover:text-teal-300">
                  <Pencil size={15} />
                </button>
                <button onClick={() => removeSpot(s.id)} className="rounded-lg p-1.5 text-sand-200/50 hover:text-sun-400">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            {s.notes && <p className="mt-2 text-sm text-sand-200/70">{s.notes}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
