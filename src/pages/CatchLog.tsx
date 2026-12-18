import { useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Trophy, Camera, Images, Pencil, Sparkles, Loader2, MapPin, Fish } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { getSpeciesInfo } from '../lib/speciesData';
import { getOfflineReg, OFFLINE_REGS_AS_OF } from '../lib/offlineRegs';
import { parseDateKey, toDateKey } from '../lib/dates';
import { haversineMiles } from '../lib/geo';
import { preparePhoto } from '../lib/photo';
import { useAuthedFetch } from '../lib/useAuthedFetch';
import { useRegulations, type RegulationEntry } from '../lib/useRegulations';
import { SpeciesCombobox } from '../components/SpeciesCombobox';
import { RegSpecs } from '../components/RegSpecs';
import { Button, Card, Field, IconButton, Notice, PageHeader } from '../components/ui';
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

function fmtDate(date: string): string {
  return parseDateKey(date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

// Handles both a regs-table id (current entries) and a legacy curated
// species slug (old entries logged before the species field was expanded
// to the full regs list), falling back to the raw stored value.
function resolveSpeciesLabel(species: string, regEntries: RegulationEntry[]): string {
  return regEntries.find((e) => e.id === species)?.species ?? getSpeciesInfo(species as Species)?.commonName ?? species;
}

function fmtSize(c: CatchLogEntry): string {
  return [c.sizeInches && `${c.sizeInches}"`, c.weightLbs && `${c.weightLbs} lb`].filter(Boolean).join(' · ');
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
  date: toDateKey(new Date()),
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
  const [deleteFailed, setDeleteFailed] = useState(false);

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
      if (res.status === 429) {
        const data = await res.json();
        setIdentifyError(`${data.error} You can still pick the species yourself.`);
        return;
      }
      if (!res.ok) throw new Error('Request failed');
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

  const onPhoto = async (file: File) => {
    let dataUrl: string;
    try {
      dataUrl = await preparePhoto(file);
    } catch {
      setIdentifyError("Couldn't open that photo. Try a different one.");
      return;
    }
    setForm((f) => ({ ...f, photoDataUrl: dataUrl }));
    identifyFish(dataUrl);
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
      <PageHeader lead="Your" title="Catch Log" />
      {deleteFailed && <Notice tone="warn">Couldn't delete that catch. Check your connection and try again.</Notice>}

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
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={startPhotoEntry}
            className="col-span-2 flex items-center gap-4 rounded-card bg-accent p-4 text-left text-deep-950"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-deep-950 text-accent">
              <Camera size={22} />
            </span>
            <span>
              <span className="block text-lg font-bold">Take a Photo</span>
              <span className="block text-sm">We'll try to identify the fish</span>
            </span>
          </button>
          <Button variant="secondary" onClick={startLibraryEntry} className="px-3">
            <Images size={18} /> From library
          </Button>
          <Button variant="secondary" onClick={startManualEntry} className="px-3">
            <Pencil size={16} /> Enter manually
          </Button>
        </div>
      )}

      {mode !== 'closed' && (
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">New catch</h2>

          {mode === 'photo' && (
            <div className="space-y-3">
              {form.photoDataUrl && (
                <img src={form.photoDataUrl} alt="Your catch" className="aspect-[4/3] w-full rounded-2xl object-cover" />
              )}
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => fileInputRef.current?.click()} className="px-3">
                  <Camera size={18} /> {form.photoDataUrl ? 'Retake' : 'Take photo'}
                </Button>
                <Button variant="secondary" onClick={() => libraryInputRef.current?.click()} className="px-3">
                  <Images size={18} /> Library
                </Button>
              </div>

              {identifying && (
                <p className="flex items-center gap-2 text-sm text-ink-muted">
                  <Loader2 size={16} className="animate-spin" /> Identifying…
                </p>
              )}
              {identifyError && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-coral">{identifyError}</p>
                  {form.photoDataUrl && (
                    <Button variant="secondary" onClick={() => identifyFish()}>
                      Try again
                    </Button>
                  )}
                </div>
              )}

              {identifyResult && (
                <div className="space-y-3 rounded-2xl bg-deep-950/50 p-4">
                  <div>
                    <p className="flex items-center gap-2 text-base font-semibold text-ink">
                      <Sparkles size={16} className="shrink-0 text-mint" />
                      {identifyResult.commonName ? `Looks like a ${identifiedName}` : `Looks like: ${identifiedName} (scientific name)`}
                    </p>
                    {identifyResult.commonName && (
                      <p className="text-sm italic text-ink-muted">{identifyResult.scientificName}</p>
                    )}
                  </div>
                  {identifyResult.confidence === 'low' && (
                    <p className="text-sm text-coral">Not fully sure — double-check the species below.</p>
                  )}
                  {!matchedInfo && (
                    <p className="text-sm text-ink-muted">Not one of the species this app tracks in detail.</p>
                  )}
                  {matchedReg && (
                    <>
                      <RegSpecs bagLimit={matchedReg.bagLimit} sizeLimit={matchedReg.sizeLimit} season={matchedReg.season} />
                      <p className="text-xs text-ink-muted">
                        Offline snapshot as of {OFFLINE_REGS_AS_OF} — confirm before keeping a fish.
                      </p>
                    </>
                  )}
                  <Link
                    to={`/chat?q=${encodeURIComponent(`What are the current Florida regulations for ${identifiedName}?`)}`}
                    className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline"
                  >
                    Confirm current regs in Chat
                  </Link>
                  <p className="text-xs italic text-ink-muted">{identifyResult.notes}</p>
                </div>
              )}
            </div>
          )}

          <div>
            <p className="mb-1.5 text-xs text-ink-muted">Species (required)</p>
            <SpeciesCombobox
              selectedId={form.species || null}
              onSelect={(id) => setForm((f) => ({ ...f, species: id ?? '' }))}
              placeholder="Search species…"
            />
          </div>
          <div className="flex gap-2">
            <Field label="Length (in)">
              <input
                value={form.sizeInches}
                onChange={(e) => setForm((f) => ({ ...f, sizeInches: e.target.value }))}
                inputMode="decimal"
                className="field"
              />
            </Field>
            <Field label="Weight (lb)">
              <input
                value={form.weightLbs}
                onChange={(e) => setForm((f) => ({ ...f, weightLbs: e.target.value }))}
                inputMode="decimal"
                className="field"
              />
            </Field>
          </div>
          <div className="flex gap-2">
            <Field label="Spot">
              <select
                value={form.spotId}
                onChange={(e) => {
                  setLocationNote(null);
                  setForm((f) => ({ ...f, spotId: e.target.value }));
                }}
                className="field"
              >
                <option value="">No spot</option>
                {spots.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Date">
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="field"
              />
            </Field>
          </div>
          {locationNote && (
            <p className="flex items-center gap-2 text-sm text-ink-muted">
              <MapPin size={16} className="shrink-0" /> {locationNote}
            </p>
          )}
          <Field label="Notes">
            <textarea
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              rows={2}
              className="field"
            />
          </Field>

          <div className="flex gap-2">
            <Button onClick={save} disabled={saving || !form.species} className="flex-1">
              {saving ? 'Saving…' : 'Save catch'}
            </Button>
            <Button variant="secondary" onClick={closeForm} disabled={saving}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {bestList.length > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-ink">
            <Trophy size={18} className="text-mint" /> Personal Bests
          </h2>
          <div className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1">
            {bestList.map((b) => (
              <div
                key={b.species}
                className="relative isolate flex h-36 w-36 shrink-0 snap-start flex-col justify-end overflow-hidden rounded-card bg-surface p-3"
              >
                {b.photoUrl && (
                  <>
                    <img src={b.photoUrl} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover" />
                    <div className="absolute inset-0 -z-10 bg-gradient-to-b from-deep-950/20 to-deep-950/90" />
                  </>
                )}
                <p className="text-2xl font-bold text-ink">
                  {b.sizeInches ? `${b.sizeInches}"` : b.weightLbs ? `${b.weightLbs} lb` : '—'}
                </p>
                <p className="line-clamp-2 text-xs text-ink">{resolveSpeciesLabel(b.species, regEntries)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-2">
        {catchLog.length > 0 && <h2 className="mb-3 text-lg font-semibold text-ink">All Catches</h2>}
        {catchLog.length === 0 && mode === 'closed' && (
          <Card className="py-8 text-center text-sm text-ink-muted">No catches logged yet.</Card>
        )}
        {catchLog.map((c) => {
          const name = resolveSpeciesLabel(c.species, regEntries);
          const spotName = spots.find((s) => s.id === c.spotId)?.name;
          const details = (
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-ink">{name}</p>
              <p className="text-xs text-ink-muted">{[fmtDate(c.date), spotName].filter(Boolean).join(' · ')}</p>
            </div>
          );
          const size = fmtSize(c) && <p className="shrink-0 text-base font-bold text-ink">{fmtSize(c)}</p>;
          return (
            <article key={c.id} className="overflow-hidden rounded-card bg-surface">
              {c.photoUrl ? (
                <div className="relative">
                  <img src={c.photoUrl} alt={name} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  <IconButton
                    label={`Delete ${name} catch`}
                    onClick={() => setDeleteTarget(c)}
                    className="absolute right-3 top-3 bg-deep-950/70 text-ink backdrop-blur-md"
                  >
                    <Trash2 size={18} />
                  </IconButton>
                  <div className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl bg-deep-950/75 px-4 py-3 backdrop-blur-md">
                    {details}
                    {size}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 py-3 pl-4 pr-2">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface-2 text-ink">
                    <Fish size={20} />
                  </span>
                  {details}
                  {size}
                  <IconButton label={`Delete ${name} catch`} onClick={() => setDeleteTarget(c)}>
                    <Trash2 size={18} />
                  </IconButton>
                </div>
              )}
              {c.notes && <p className={`px-4 pb-4 text-sm text-ink ${c.photoUrl ? 'pt-3' : ''}`}>{c.notes}</p>}
            </article>
          );
        })}
      </section>

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete this ${deleteTarget ? resolveSpeciesLabel(deleteTarget.species, regEntries) : ''} catch?`}
        message="This can't be undone."
        onConfirm={() => {
          setDeleteFailed(false);
          if (deleteTarget) removeCatch(deleteTarget.id).catch(() => setDeleteFailed(true));
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
