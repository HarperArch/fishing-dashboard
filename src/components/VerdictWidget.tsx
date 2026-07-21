import type { Verdict, ReasonTone } from '../lib/verdict';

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

const TONE_ICON: Record<ReasonTone, string> = {
  good: '✅',
  warn: '⚠️',
  bad: '❌',
};

const SCORE_COLOR = (score: number) =>
  score >= 70 ? 'text-teal-300' : score >= 40 ? 'text-sun-400' : 'text-sand-200/60';

export function VerdictWidget({ verdict }: { verdict: Verdict }) {
  return (
    <div className="rounded-2xl border border-deep-700 bg-deep-900/60 p-5">
      <div className="flex items-center justify-between gap-3 mb-1">
        <span className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium ${LABEL_STYLES[verdict.label]}`}>
          {verdict.label}
        </span>
        {verdict.window && (
          <span className="font-display text-lg text-sand-200">{formatWindow(verdict.window)}</span>
        )}
      </div>
      {verdict.label !== 'No data yet' && (
        <p className={`font-display text-3xl mb-3 ${SCORE_COLOR(verdict.score)}`}>
          {verdict.score}<span className="text-base text-sand-200/40">/100</span>
        </p>
      )}
      <ul className="space-y-1.5 text-sm text-sand-200/75">
        {verdict.reasons.map((r, i) => (
          <li key={i} className="flex gap-2">
            <span className="shrink-0">{TONE_ICON[r.tone]}</span>
            <span>{r.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
