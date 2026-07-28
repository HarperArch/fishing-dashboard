import { Check, AlertTriangle, X } from 'lucide-react';
import type { Verdict, ReasonTone } from '../lib/verdict';
import { ScoreGauge } from './ScoreGauge';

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

const TONE_STYLE: Record<ReasonTone, { icon: typeof Check; className: string }> = {
  good: { icon: Check, className: 'bg-teal-400/20 text-teal-300' },
  warn: { icon: AlertTriangle, className: 'bg-sun-400/20 text-sun-400' },
  bad: { icon: X, className: 'bg-sun-500/20 text-sun-500' },
};

export function VerdictWidget({ verdict }: { verdict: Verdict }) {
  return (
    <div className="rounded-2xl border border-deep-700 bg-deep-900/60 p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <span className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium ${LABEL_STYLES[verdict.label]}`}>
          {verdict.label}
        </span>
        {verdict.window && (
          <div className="text-right shrink-0">
            <p className="text-[10px] uppercase tracking-wide text-sand-200/40">Best window</p>
            <p className="font-display text-base text-sand-200">{formatWindow(verdict.window)}</p>
          </div>
        )}
      </div>
      {verdict.label !== 'No data yet' && (
        <div className="space-y-4">
          <div className="flex justify-center">
            <ScoreGauge score={verdict.score} />
          </div>
          <ul className="space-y-2 text-sm text-sand-200/75">
            {verdict.reasons.map((r, i) => {
              const tone = TONE_STYLE[r.tone];
              const Icon = tone.icon;
              return (
                <li key={i} className="flex gap-2">
                  <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded ${tone.className}`}>
                    <Icon size={11} strokeWidth={3} />
                  </span>
                  <span>{r.text}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
