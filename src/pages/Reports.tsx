import { ExternalLink } from 'lucide-react';
import { REPORT_SOURCES } from '../lib/reportSources';

export function Reports() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-sand-200/60">
        Real, existing report sources — not a live feed. Tap through to see what other anglers are catching right now.
      </p>
      <div className="space-y-3">
        {REPORT_SOURCES.map((r) => (
          <a
            key={r.url}
            href={r.url}
            target="_blank"
            rel="noreferrer"
            className="block rounded-xl border border-deep-700 bg-deep-900/50 p-4 hover:border-deep-600"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-base text-sand-200">{r.name}</p>
              <ExternalLink size={15} className="shrink-0 text-teal-400" />
            </div>
            <p className="text-xs text-sand-200/50 mt-0.5">{r.region}</p>
            <p className="text-sm text-sand-200/70 mt-1.5">{r.description}</p>
          </a>
        ))}
      </div>
    </div>
  );
}
