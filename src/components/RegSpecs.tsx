function Spec({ label, value, wide }: { label: string; value: string; wide: boolean }) {
  return (
    <div className={`rounded-2xl bg-surface-2 p-3 ${wide ? 'col-span-2' : ''}`}>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="mt-1 text-sm font-semibold leading-snug text-ink">{value}</dd>
    </div>
  );
}

/** Bag, size and season tiles. Size and season share a row only when both are
 * short, since some of the official wording runs to several sentences. */
export function RegSpecs({ bagLimit, sizeLimit, season }: { bagLimit: string; sizeLimit: string; season: string }) {
  const stacked = Math.max(sizeLimit.length, season.length) > 60;
  return (
    <dl className="grid grid-cols-2 gap-2">
      <Spec label="Bag limit" value={bagLimit} wide />
      <Spec label="Size limit" value={sizeLimit} wide={stacked} />
      <Spec label="Season" value={season} wide={stacked} />
    </dl>
  );
}
