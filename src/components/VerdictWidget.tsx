import type { Verdict } from '../lib/verdict';

function formatWindow(window: Verdict['window']): string {
  if (!window) return '';
  const fmt = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return `${fmt(window.start)}–${fmt(window.end)}`;
}

const LABEL_STYLES: Record<Verdict['label'], string> = {
  'Strong bite window': 'bg-teal-400/15 text-teal-300 border-teal-400/40',
  'Good bite window': 'bg-sun-400/15 text-sun-400 border-sun-400/40',
  'Slow window expected': 'bg-deep-700/40 text-sand-200/70 border-deep-600',
  'No data yet': 'bg-deep-700/40 text-sand-200/50 border-deep-600',
};

export function VerdictWidget({ verdict }: { verdict: Verdict }) {
  return (
    <div className="rounded-2xl border border-deep-700 bg-deep-900/60 p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium ${LABEL_STYLES[verdict.label]}`}>
          {verdict.label}
        </span>
        {verdict.window && (
          <span className="font-display text-lg text-sand-200">{formatWindow(verdict.window)}</span>
        )}
      </div>
      <ul className="space-y-1.5 text-sm text-sand-200/75">
        {verdict.reasons.map((r, i) => (
          <li key={i} className="flex gap-2">
            <span className="text-teal-400">•</span>
            <span>{r}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
