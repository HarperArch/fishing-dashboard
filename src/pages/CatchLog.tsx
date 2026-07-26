import { useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Trophy, Camera, Images, Pencil, Sparkles, Loader2, MapPin } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { getSpeciesInfo } from '../lib/speciesData';
import { getOfflineReg, OFFLINE_REGS_AS_OF } from '../lib/offlineRegs';
import { haversineMiles } from '../lib/geo';
import { useAuthedFetch } from '../lib/useAuthedFetch';
import { useRegulations, type RegulationEntry } from '../lib/useRegulations';
import { SpeciesCombobox } from '../components/SpeciesCombobox';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Species, CatchLogEntry, Spot } from '../types';

// How close live GPS needs to be to one of your saved spots to auto-select
// it — i.e. what "you're out fishing at a spot you know" means here.
const NEARBY_SPOT_MILES = 0.5;

interface IdentifyResult {
  commonName: string | null;
  scientificName: string;
  regsId: string | null;
  matchedSpeciesId: Species | 'unknown';
  confidence: 'high' | 'medium' | 'low';
  notes: string;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

// Handles both a regs-table id (current entries) and a legacy curated
// species slug (old entries logged before the species field was expanded
// to the full regs list), falling back to the raw stored value.
function resolveSpeciesLabel(species: string, regEntries: RegulationEntry[]): string {
  return regEntries.find((e) => e.id === species)?.species ?? getSpeciesInfo(species as Species)?.commonName ?? species;
}

function personalBests(log: CatchLogEntry[]): Record<string, CatchLogEntry> {
  const bests: Record<string, CatchLogEntry> = {};
  for (const entry of log) {
    const current = bests[entry.species];
    const entrySize = entry.sizeInches ?? -1;
    const currentSize = current?.sizeInches ?? -1;
    if (!current || entrySize > currentSize) bests[entry.species] = entry;
  }
  return bests;
}

interface FormState {
  species: string;
  sizeInches: string;
  weightLbs: string;
  spotId: string;
  date: string;
  notes: string;
  photoDataUrl?: string;
}

const emptyForm = (defaultSpotId?: string): FormState => ({
  species: '',
  sizeInches: '',
  weightLbs: '',
  spotId: defaultSpotId ?? '',
  date: new Date().toISOString().slice(0, 10),
  notes: '',
});

type EntryMode = 'closed' | 'photo' | 'manual';

export function CatchLog() {
  const authedFetch = useAuthedFetch();
  const { entries: regEntries } = useRegulations();
  const { catchLog, addCatch, removeCatch, spots, activeSpotId } = useAppState();
  const [mode, setMode] = useState<EntryMode>('closed');
  const [form, setForm] = useState<FormState>(() => emptyForm(activeSpotId ?? undefined));
  const fileInputRef = useRef<HTMLInputElement>(null);
  const libraryInputRef = useRef<HTMLInputElement>(null);

  const [identifying, setIdentifying] = useState(false);
  const [identifyResult, setIdentifyResult] = useState<IdentifyResult | null>(null);
  const [identifyError, setIdentifyError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CatchLogEntry | null>(null);

  const bests = useMemo(() => personalBests(catchLog), [catchLog]);

  const findNearbySpot = (lat: number, lon: number): Spot | null => {
    let closest: Spot | null = null;
    let closestDist = Infinity;
    for (const s of spots) {
      const d = haversineMiles(lat, lon, s.coords.lat, s.coords.lon);
      if (d < closestDist) {
        closestDist = d;
        closest = s;
      }
    }
    return closest && closestDist <= NEARBY_SPOT_MILES ? closest : null;
  };

  const identifyFish = async (photoDataUrl?: string) => {
    const target = photoDataUrl ?? form.photoDataUrl;
    if (!target || identifying) return;
    setIdentifying(true);
    setIdentifyError(null);
    setIdentifyResult(null);
    try {
      const res = await authedFetch('/api/identify-fish', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: target }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? 'Request failed');
      }
      const result: IdentifyResult = await res.json();
      setIdentifyResult(result);
      if (result.regsId) {
        setForm((f) => ({ ...f, species: result.regsId as string }));
      }
    } catch {
      setIdentifyError("Couldn't identify the fish. Check your connection and try again.");
    } finally {
      setIdentifying(false);
    }
  };

  const onPhoto = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setForm((f) => ({ ...f, photoDataUrl: dataUrl }));
      identifyFish(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const closeForm = () => {
    setMode('closed');
    setForm(emptyForm(activeSpotId ?? undefined));
    setIdentifyResult(null);
    setIdentifyError(null);
    setLocationNote(null);
  };

  const autoDetectSpot = () => {
    const defaultSpotId = activeSpotId ?? '';
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearby = findNearbySpot(pos.coords.latitude, pos.coords.longitude);
        if (!nearby) return;
        // Only apply if the user hasn't already changed the spot themselves.
        setForm((f) => (f.spotId === defaultSpotId ? { ...f, spotId: nearby.id } : f));
        setLocationNote(`Using your current location: ${nearby.name}`);
      },
      () => {
        // Permission denied or unavailable — keep the active-spot default, no error needed.
      },
      { timeout: 8000, maximumAge: 60000 }
    );
  };

  const startPhotoEntry = () => {
    setForm(emptyForm(activeSpotId ?? undefined));
    setIdentifyResult(null);
    setIdentifyError(null);
    setLocationNote(null);
    setMode('photo');
    fileInputRef.current?.click();
    autoDetectSpot();
  };

  const startLibraryEntry = () => {
    setForm(emptyForm(activeSpotId ?? undefined));
    setIdentifyResult(null);
    setIdentifyError(null);
    setLocationNote(null);
    setMode('photo');
    libraryInputRef.current?.click();
    autoDetectSpot();
  };

  const startManualEntry = () => {
    setForm(emptyForm(activeSpotId ?? undefined));
    setIdentifyResult(null);
    setIdentifyError(null);
    setLocationNote(null);
    setMode('manual');
    autoDetectSpot();
  };

  const save = async () => {
    setSaving(true);
    try {
      await addCatch({
        species: form.species,
        sizeInches: form.sizeInches ? parseFloat(form.sizeInches) : undefined,
        weightLbs: form.weightLbs ? parseFloat(form.weightLbs) : undefined,
        spotId: form.spotId || undefined,
        date: form.date,
        notes: form.notes || undefined,
        photoDataUrl: form.photoDataUrl,
      });
      closeForm();
    } finally {
      setSaving(false);
    }
  };

  const bestList = Object.values(bests);
  const matchedSpecies = identifyResult && identifyResult.matchedSpeciesId !== 'unknown' ? identifyResult.matchedSpeciesId : null;
  const matchedInfo = matchedSpecies ? getSpeciesInfo(matchedSpecies) : null;
  const matchedReg = matchedSpecies ? getOfflineReg(matchedSpecies) : null;
  const identifiedName = identifyResult?.commonName ?? identifyResult?.scientificName ?? '';

  return (
    <div className="space-y-5">
      {bestList.length > 0 && (
        <section>
          <h2 className="text-sm uppercase tracking-wide text-sand-200/50 mb-2 flex items-center gap-1.5">
            <Trophy size={14} className="text-sun-400" /> Personal Bests
          </h2>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
            {bestList.map((b) => (
              <div key={b.species} className="shrink-0 rounded-xl border border-deep-700 bg-deep-900/50 px-3 py-2 min-w-[130px]">
                <p className="text-xs text-sand-200/50">{resolveSpeciesLabel(b.species, regEntries)}</p>
                <p className="font-display text-lg text-sand-200">{b.sizeInches ? `${b.sizeInches}"` : b.weightLbs ? `${b.weightLbs} lb` : '—'}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onPhoto(e.target.files[0])}
      />
      <input
        ref={libraryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onPhoto(e.target.files[0])}
      />

      {mode === 'closed' && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <button
              onClick={startPhotoEntry}
              className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-deep-600 py-4 text-sm text-teal-300 hover:border-teal-400"
            >
              <Camera size={18} /> Take a Photo
            </button>
            <button
              onClick={startLibraryEntry}
              className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-deep-600 py-4 text-sm text-teal-300 hover:border-teal-400"
            >
              <Images size={18} /> Choose from Library
            </button>
          </div>
          <button
            onClick={startManualEntry}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-deep-600 py-3 text-sm text-sand-200/70 hover:border-deep-400"
          >
            <Pencil size={16} /> Enter Manually
          </button>
        </div>
      )}

      {mode !== 'closed' && (
        <div className="rounded-xl border border-deep-700 bg-deep-900/60 p-4 space-y-3">
          {mode === 'photo' && (
            <div className="space-y-2">
              {form.photoDataUrl ? (
                <div className="flex items-start gap-3">
                  <div className="relative w-fit shrink-0">
                    <img src={form.photoDataUrl} alt="Catch" className="h-28 w-28 rounded-lg object-cover" />
                    <div className="absolute -right-2 -top-2 flex gap-1">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        title="Retake photo"
                        className="rounded-full bg-deep-950 border border-deep-700 p-1"
                      >
                        <Camera size={12} />
                      </button>
                      <button
                        onClick={() => libraryInputRef.current?.click()}
                        title="Choose from library"
                        className="rounded-full bg-deep-950 border border-deep-700 p-1"
                      >
                        <Images size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 space-y-1.5 pt-1">
                    {identifying && (
                      <p className="flex items-center gap-1.5 text-xs text-sand-200/50">
                        <Loader2 size={13} className="animate-spin" /> Identifying…
                      </p>
                    )}
                    {identifyError && (
                      <div className="space-y-1">
                        <p className="text-xs text-sun-400">{identifyError}</p>
                        <button onClick={() => identifyFish()} className="text-xs text-teal-300 underline">
                          Try again
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex gap-3">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 text-xs text-sand-200/50"
                  >
                    <Camera size={14} /> Take a photo
                  </button>
                  <button
                    onClick={() => libraryInputRef.current?.click()}
                    className="flex items-center gap-1.5 text-xs text-sand-200/50"
                  >
                    <Images size={14} /> Choose from library
                  </button>
                </div>
              )}

              {identifyResult && (
                <div className="rounded-xl border border-deep-700 bg-deep-900/40 p-3 space-y-2">
                  <p className="flex items-center gap-1.5 font-display text-sm text-sand-200">
                    <Sparkles size={13} className="text-teal-300 shrink-0" />
                    {identifyResult.commonName ? `Looks like a ${identifiedName}` : `Looks like: ${identifiedName} (scientific name)`}
                  </p>
                  {identifyResult.commonName && (
                    <p className="text-xs italic text-sand-200/50">{identifyResult.scientificName}</p>
                  )}
                  {identifyResult.confidence === 'low' && (
                    <p className="text-xs text-sun-400">Not fully sure — double-check the species dropdown.</p>
                  )}
                  {!matchedInfo && (
                    <p className="text-xs text-sand-200/50">Not one of the species this app tracks in detail.</p>
                  )}
                  {matchedReg && (
                    <div className="text-xs text-sand-200/70 space-y-1 pt-1 border-t border-deep-700/60">
                      <p><span className="text-sand-200/50">Bag limit: </span>{matchedReg.bagLimit}</p>
                      <p><span className="text-sand-200/50">Size limit: </span>{matchedReg.sizeLimit}</p>
                      <p><span className="text-sand-200/50">Season: </span>{matchedReg.season}</p>
                      <p className="text-sand-200/40">Offline snapshot as of {OFFLINE_REGS_AS_OF} — confirm before keeping a fish.</p>
                    </div>
                  )}
                  <Link
                    to={`/chat?q=${encodeURIComponent(`What are the current Florida regulations for ${identifiedName}?`)}`}
                    className="block text-xs text-teal-300 underline"
                  >
                    Confirm current regs in Chat →
                  </Link>
                  <p className="text-xs text-sand-200/40 italic">{identifyResult.notes}</p>
                </div>
              )}
            </div>
          )}

          <SpeciesCombobox
            selectedId={form.species || null}
            onSelect={(id) => setForm((f) => ({ ...f, species: id ?? '' }))}
            placeholder="Search species…"
          />
          <div className="flex gap-2">
            <input
              value={form.sizeInches}
              onChange={(e) => setForm((f) => ({ ...f, sizeInches: e.target.value }))}
              placeholder="Size (in)"
              inputMode="decimal"
              className="w-1/2 rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
            />
            <input
              value={form.weightLbs}
              onChange={(e) => setForm((f) => ({ ...f, weightLbs: e.target.value }))}
              placeholder="Weight (lb)"
              inputMode="decimal"
              className="w-1/2 rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={form.spotId}
              onChange={(e) => {
                setLocationNote(null);
                setForm((f) => ({ ...f, spotId: e.target.value }));
              }}
              className="w-1/2 rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200"
            >
              <option value="">No spot</option>
              {spots.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              className="w-1/2 rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200"
            />
          </div>
          {locationNote && (
            <p className="flex items-center gap-1.5 text-xs text-teal-300/80">
              <MapPin size={12} className="shrink-0" /> {locationNote}
            </p>
          )}
          <textarea
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Notes"
            rows={2}
            className="w-full rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
          />

          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={saving || !form.species}
              className="flex-1 rounded-lg bg-teal-400 py-2 text-sm font-medium text-deep-950 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save catch'}
            </button>
            <button onClick={closeForm} disabled={saving} className="rounded-lg border border-deep-700 px-4 py-2 text-sm text-sand-200/70 disabled:opacity-50">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {catchLog.length === 0 && mode === 'closed' && (
          <p className="text-center text-sm text-sand-200/40 py-6">No catches logged yet.</p>
        )}
        {catchLog.map((c) => (
          <div key={c.id} className="rounded-xl border border-deep-700 bg-deep-900/40 p-4 flex gap-3">
            {c.photoUrl && <img src={c.photoUrl} alt="" className="h-16 w-16 rounded-lg object-cover shrink-0" />}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-base text-sand-200">{resolveSpeciesLabel(c.species, regEntries)}</p>
                <button onClick={() => setDeleteTarget(c)} className="text-sand-200/40 hover:text-sun-400 shrink-0">
                  <Trash2 size={15} />
                </button>
              </div>
              <p className="text-xs text-sand-200/50">
                {fmtDate(c.date)}
                {c.sizeInches ? ` · ${c.sizeInches}"` : ''}
                {c.weightLbs ? ` · ${c.weightLbs} lb` : ''}
                {c.spotId ? ` · ${spots.find((s) => s.id === c.spotId)?.name ?? ''}` : ''}
              </p>
              {c.notes && <p className="text-sm text-sand-200/70 mt-1">{c.notes}</p>}
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete this ${deleteTarget ? resolveSpeciesLabel(deleteTarget.species, regEntries) : ''} catch?`}
        message="This can't be undone."
        onConfirm={() => {
          if (deleteTarget) removeCatch(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
