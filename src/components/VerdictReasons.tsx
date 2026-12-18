import { Check, AlertTriangle, X } from 'lucide-react';
import type { ReasonTone, VerdictReason } from '../lib/verdict';
import { Card } from './ui';

const TONE_STYLE: Record<ReasonTone, { icon: typeof Check; className: string }> = {
  good: { icon: Check, className: 'bg-mint/15 text-mint' },
  warn: { icon: AlertTriangle, className: 'bg-coral/15 text-coral' },
  bad: { icon: X, className: 'bg-coral text-deep-950' },
};

export function VerdictReasons({ reasons }: { reasons: VerdictReason[] }) {
  return (
    <Card>
      <ul className="space-y-3 text-sm leading-relaxed text-ink">
        {reasons.map((r, i) => {
          const { icon: Icon, className } = TONE_STYLE[r.tone];
          return (
            <li key={i} className="flex gap-3">
              <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${className}`}>
                <Icon size={12} strokeWidth={3} />
              </span>
              <span>{r.text}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
