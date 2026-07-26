import { Link } from 'react-router-dom';
import { WifiOff, ExternalLink, Search } from 'lucide-react';
import { OFFLINE_REGS, OFFLINE_REGS_AS_OF } from '../lib/offlineRegs';
import { getSpeciesInfo } from '../lib/speciesData';

export function OfflineReference() {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-xl border border-sun-500/50 bg-sun-500/10 p-3 text-xs text-sun-400">
        <WifiOff size={15} className="shrink-0 mt-0.5" />
        <p>
          Cached snapshot as of <strong>{OFFLINE_REGS_AS_OF}</strong> — works with no signal, but is NOT live.
          Regulations change. Confirm via Chat or myfwc.com once you have signal before keeping a fish based on this alone.
          Florida <strong>state</strong> waters only (3 nm offshore on the Atlantic coast, 9 nm on the Gulf coast) —
          federal water beyond that isn't covered here.
        </p>
      </div>

      <Link
        to="/regulations"
        className="flex items-center gap-1.5 text-xs text-teal-300 hover:text-teal-200"
      >
        <Search size={12} />
        Have signal? Search the full regulations database →
      </Link>

      <div className="space-y-3">
        {OFFLINE_REGS.map((r) => {
          const info = getSpeciesInfo(r.species);
          return (
            <div key={r.species} className="rounded-xl border border-deep-700 bg-deep-900/50 p-4 space-y-1.5">
              <p className="font-display text-base text-sand-200">
                {info?.emoji} {info?.commonName ?? r.species}
              </p>
              <p className="text-sm text-sand-200/75">
                <span className="text-sand-200/50">Bag limit: </span>
                {r.bagLimit}
              </p>
              <p className="text-sm text-sand-200/75">
                <span className="text-sand-200/50">Size limit: </span>
                {r.sizeLimit}
              </p>
              <p className="text-sm text-sand-200/75">
                <span className="text-sand-200/50">Season: </span>
                {r.season}
              </p>
              {r.regionalNote && <p className="text-xs text-sun-400/90 pt-1">{r.regionalNote}</p>}
              <a
                href={r.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs text-teal-300 underline pt-1"
              >
                <ExternalLink size={11} className="shrink-0" />
                Verify on FWC
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
}
