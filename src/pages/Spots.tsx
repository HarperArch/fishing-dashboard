import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Pencil, Plus } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { SpotsMap } from '../components/SpotsMap';
import { SpotForm } from '../components/SpotForm';
import { Card, Chip, IconButton, PageHeader } from '../components/ui';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SPOT_PHOTOS } from '../lib/spotPhotos';
import { SPOT_TYPES, emptySpotForm, useScrollToMap, type SpotFormValue } from '../lib/spotForm';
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
      <PageHeader lead="Your fishing" title="Spots" />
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
        <Card>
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
        </Card>
      )}

      <div className="space-y-2 pb-20">
        {spots.length === 0 && (
          <Card className="text-center text-sm text-ink-muted">No spots yet. Tap + to add your first one.</Card>
        )}
        {spots.map((s) => {
          const active = s.id === activeSpotId;
          return (
            <div key={s.id} className={`rounded-card bg-surface p-3 ${active ? 'ring-2 ring-accent' : ''}`}>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveSpotId(s.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl text-left"
                >
                  <img src={SPOT_PHOTOS[s.type]} alt="" className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
                  <span className="min-w-0">
                    <span className="block text-base font-semibold text-ink">{s.name}</span>
                    <span className="block text-xs text-ink-muted">
                      {SPOT_TYPES.find((t) => t.value === s.type)?.label} · {s.coords.lat.toFixed(4)}, {s.coords.lon.toFixed(4)}
                    </span>
                    {active && <Chip className="mt-1.5 bg-accent/15 text-accent">Active on Home</Chip>}
                  </span>
                </button>
                <div className="flex shrink-0">
                  <IconButton label={`Edit ${s.name}`} onClick={() => startEdit(s)}>
                    <Pencil size={18} />
                  </IconButton>
                  <IconButton label={`Delete ${s.name}`} onClick={() => setDeleteTarget(s)}>
                    <Trash2 size={18} />
                  </IconButton>
                </div>
              </div>
              {s.notes && <p className="mt-2 px-1 text-sm text-ink">{s.notes}</p>}
            </div>
          );
        })}
      </div>

      <Link
        to="/spots/new"
        aria-label="Add a spot"
        className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-deep-950 shadow-lg shadow-black/40"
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
