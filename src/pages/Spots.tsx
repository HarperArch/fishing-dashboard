import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Pencil, Plus } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { SpotsMap } from '../components/SpotsMap';
import { SpotForm } from '../components/SpotForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { emptySpotForm, useScrollToMap, type SpotFormValue } from '../lib/spotForm';
import type { Spot } from '../types';

export function Spots() {
  const { spots, updateSpot, removeSpot, activeSpotId, setActiveSpotId } = useAppState();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SpotFormValue>(emptySpotForm());
  const [pickingOnMap, setPickingOnMap] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Spot | null>(null);
  const { mapRef, scrollToMap } = useScrollToMap();

  const startEdit = (spot: Spot) => {
    setForm({
      name: spot.name,
      type: spot.type,
      lat: String(spot.coords.lat),
      lon: String(spot.coords.lon),
      notes: spot.notes,
    });
    setEditingId(spot.id);
    setPickingOnMap(false);
  };

  const cancel = () => {
    setEditingId(null);
    setPickingOnMap(false);
  };

  const save = async () => {
    const lat = parseFloat(form.lat);
    const lon = parseFloat(form.lon);
    if (!editingId || !form.name.trim() || Number.isNaN(lat) || Number.isNaN(lon)) return;
    setSaving(true);
    try {
      await updateSpot(editingId, { name: form.name.trim(), type: form.type, coords: { lat, lon }, notes: form.notes });
      cancel();
    } finally {
      setSaving(false);
    }
  };

  const pendingLat = parseFloat(form.lat);
  const pendingLon = parseFloat(form.lon);
  const pendingPin =
    editingId && !Number.isNaN(pendingLat) && !Number.isNaN(pendingLon) ? { lat: pendingLat, lon: pendingLon } : null;

  return (
    <div className="space-y-4">
      <div ref={mapRef}>
        <SpotsMap
          spots={spots}
          activeSpotId={activeSpotId}
          onSelect={setActiveSpotId}
          pickMode={pickingOnMap}
          onPick={(lat, lon) => {
            setForm((f) => ({ ...f, lat: lat.toFixed(5), lon: lon.toFixed(5) }));
            setPickingOnMap(false);
          }}
          pendingPin={pendingPin}
        />
      </div>

      {editingId && (
        <div className="rounded-xl border border-deep-700 bg-deep-900/60 p-4">
          <SpotForm
            value={form}
            onChange={setForm}
            pickingOnMap={pickingOnMap}
            onStartPicking={() => {
              setPickingOnMap(true);
              scrollToMap();
            }}
            onSave={save}
            onCancel={cancel}
            saving={saving}
          />
        </div>
      )}

      <div className="space-y-2 pb-20">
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
                <button onClick={() => setDeleteTarget(s)} className="rounded-lg p-1.5 text-sand-200/50 hover:text-sun-400">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            {s.notes && <p className="mt-2 text-sm text-sand-200/70">{s.notes}</p>}
          </div>
        ))}
      </div>

      <Link
        to="/spots/new"
        aria-label="Add a spot"
        className="fixed bottom-24 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-teal-400 text-deep-950 shadow-lg shadow-black/40"
      >
        <Plus size={24} />
      </Link>

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete "${deleteTarget?.name}"?`}
        message="This can't be undone."
        onConfirm={() => {
          if (deleteTarget) removeSpot(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
