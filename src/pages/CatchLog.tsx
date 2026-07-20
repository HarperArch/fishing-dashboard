import { useState, useMemo, useRef } from 'react';
import { Plus, Trash2, Trophy, Camera, X } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { SPECIES_LIST } from '../lib/speciesData';
import type { Species, CatchLogEntry } from '../types';

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

function speciesLabel(id: Species): string {
  return SPECIES_LIST.find((s) => s.id === id)?.commonName ?? id;
}

function personalBests(log: CatchLogEntry[]): Record<Species, CatchLogEntry> {
  const bests = {} as Record<Species, CatchLogEntry>;
  for (const entry of log) {
    const current = bests[entry.species];
    const entrySize = entry.sizeInches ?? -1;
    const currentSize = current?.sizeInches ?? -1;
    if (!current || entrySize > currentSize) bests[entry.species] = entry;
  }
  return bests;
}

interface FormState {
  species: Species;
  sizeInches: string;
  weightLbs: string;
  spotId: string;
  date: string;
  notes: string;
  photoDataUrl?: string;
}

const emptyForm = (defaultSpotId?: string): FormState => ({
  species: SPECIES_LIST[0].id,
  sizeInches: '',
  weightLbs: '',
  spotId: defaultSpotId ?? '',
  date: new Date().toISOString().slice(0, 10),
  notes: '',
});

export function CatchLog() {
  const { catchLog, addCatch, removeCatch, spots, activeSpotId } = useAppState();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<FormState>(() => emptyForm(activeSpotId ?? undefined));
  const fileInputRef = useRef<HTMLInputElement>(null);

  const bests = useMemo(() => personalBests(catchLog), [catchLog]);

  const onPhoto = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, photoDataUrl: reader.result as string }));
    reader.readAsDataURL(file);
  };

  const save = () => {
    addCatch({
      species: form.species,
      sizeInches: form.sizeInches ? parseFloat(form.sizeInches) : undefined,
      weightLbs: form.weightLbs ? parseFloat(form.weightLbs) : undefined,
      spotId: form.spotId || undefined,
      date: form.date,
      notes: form.notes || undefined,
      photoDataUrl: form.photoDataUrl,
    });
    setForm(emptyForm(activeSpotId ?? undefined));
    setAdding(false);
  };

  const bestList = Object.values(bests);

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
                <p className="text-xs text-sand-200/50">{speciesLabel(b.species)}</p>
                <p className="font-display text-lg text-sand-200">{b.sizeInches ? `${b.sizeInches}"` : b.weightLbs ? `${b.weightLbs} lb` : '—'}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {!adding && (
        <button
          onClick={() => setAdding(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-deep-600 py-3 text-sm text-teal-300 hover:border-teal-400"
        >
          <Plus size={16} /> Log a catch
        </button>
      )}

      {adding && (
        <div className="rounded-xl border border-deep-700 bg-deep-900/60 p-4 space-y-3">
          <select
            value={form.species}
            onChange={(e) => setForm((f) => ({ ...f, species: e.target.value as Species }))}
            className="w-full rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200"
          >
            {SPECIES_LIST.map((s) => (
              <option key={s.id} value={s.id}>{s.emoji} {s.commonName}</option>
            ))}
          </select>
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
              onChange={(e) => setForm((f) => ({ ...f, spotId: e.target.value }))}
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
          <textarea
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Notes"
            rows={2}
            className="w-full rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && onPhoto(e.target.files[0])}
          />
          {form.photoDataUrl ? (
            <div className="relative w-fit">
              <img src={form.photoDataUrl} alt="Catch" className="h-24 w-24 rounded-lg object-cover" />
              <button
                onClick={() => setForm((f) => ({ ...f, photoDataUrl: undefined }))}
                className="absolute -right-2 -top-2 rounded-full bg-deep-950 border border-deep-700 p-1"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 text-xs text-sand-200/50"
            >
              <Camera size={14} /> Attach a photo
            </button>
          )}

          <div className="flex gap-2">
            <button onClick={save} className="flex-1 rounded-lg bg-teal-400 py-2 text-sm font-medium text-deep-950">
              Save catch
            </button>
            <button onClick={() => setAdding(false)} className="rounded-lg border border-deep-700 px-4 py-2 text-sm text-sand-200/70">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {catchLog.length === 0 && !adding && (
          <p className="text-center text-sm text-sand-200/40 py-6">No catches logged yet.</p>
        )}
        {catchLog.map((c) => (
          <div key={c.id} className="rounded-xl border border-deep-700 bg-deep-900/40 p-4 flex gap-3">
            {c.photoDataUrl && <img src={c.photoDataUrl} alt="" className="h-16 w-16 rounded-lg object-cover shrink-0" />}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-base text-sand-200">{speciesLabel(c.species)}</p>
                <button onClick={() => removeCatch(c.id)} className="text-sand-200/40 hover:text-sun-400 shrink-0">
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
    </div>
  );
}
