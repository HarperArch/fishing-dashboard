import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { SpotsMap } from '../components/SpotsMap';
import { SpotForm } from '../components/SpotForm';
import { emptySpotForm, useScrollToMap } from '../lib/spotForm';

export function AddSpot() {
  const navigate = useNavigate();
  const { spots, addSpot } = useAppState();
  const [form, setForm] = useState(emptySpotForm());
  const [pickingOnMap, setPickingOnMap] = useState(true);
  const [saving, setSaving] = useState(false);
  const { mapRef, scrollToMap } = useScrollToMap();

  const save = async () => {
    const lat = parseFloat(form.lat);
    const lon = parseFloat(form.lon);
    if (!form.name.trim() || Number.isNaN(lat) || Number.isNaN(lon)) return;
    setSaving(true);
    try {
      await addSpot({ name: form.name.trim(), type: form.type, coords: { lat, lon }, notes: form.notes });
      navigate('/spots');
    } finally {
      setSaving(false);
    }
  };

  const pendingLat = parseFloat(form.lat);
  const pendingLon = parseFloat(form.lon);
  const pendingPin = !Number.isNaN(pendingLat) && !Number.isNaN(pendingLon) ? { lat: pendingLat, lon: pendingLon } : null;

  return (
    <div className="space-y-4">
      <button
        onClick={() => navigate('/spots')}
        className="flex items-center gap-1 text-sm text-sand-200/60 hover:text-sand-200"
      >
        <ChevronLeft size={16} /> Back to Spots
      </button>
      <h1 className="font-display text-lg text-sand-200">Add a Spot</h1>

      <div ref={mapRef}>
        <SpotsMap
          spots={spots}
          activeSpotId={null}
          onSelect={() => {}}
          pickMode={pickingOnMap}
          onPick={(lat, lon) => {
            setForm((f) => ({ ...f, lat: lat.toFixed(5), lon: lon.toFixed(5) }));
            setPickingOnMap(false);
          }}
          pendingPin={pendingPin}
        />
      </div>

      <SpotForm
        value={form}
        onChange={setForm}
        pickingOnMap={pickingOnMap}
        onStartPicking={() => {
          setPickingOnMap(true);
          scrollToMap();
        }}
        onSave={save}
        onCancel={() => navigate('/spots')}
        saving={saving}
      />
    </div>
  );
}
