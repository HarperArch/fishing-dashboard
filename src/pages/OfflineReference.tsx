import { Link } from 'react-router-dom';
import { ExternalLink, Search } from 'lucide-react';
import { OFFLINE_REGS, OFFLINE_REGS_AS_OF } from '../lib/offlineRegs';
import { getSpeciesInfo } from '../lib/speciesData';
import { RegSpecs } from '../components/RegSpecs';
import { Card, Notice, PageHeader } from '../components/ui';

export function OfflineReference() {
  return (
    <div className="space-y-4">
      <PageHeader lead="No signal?" title="Offline Reference" backTo="/regulations" />

      <Notice tone="warn">
        <p>
          Saved snapshot from <strong>{OFFLINE_REGS_AS_OF}</strong>. It is <strong>not live</strong>, and regulations
          change. Confirm in Chat or at myfwc.com once you have signal before keeping a fish based on this alone.
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          Covers Florida state waters only: 3 nautical miles out on the Atlantic coast, 9 on the Gulf coast. Federal
          waters beyond that aren't covered here.
        </p>
      </Notice>

      <Link to="/regulations" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent">
        <Search size={16} /> Have signal? Search all regulations
      </Link>

      <div className="space-y-2">
        {OFFLINE_REGS.map((r) => {
          const info = getSpeciesInfo(r.species);
          return (
            <Card key={r.species} className="space-y-3">
              <h2 className="text-lg font-semibold text-ink">
                {info?.emoji} {info?.commonName ?? r.species}
              </h2>
              <RegSpecs bagLimit={r.bagLimit} sizeLimit={r.sizeLimit} season={r.season} />
              {r.regionalNote && <p className="text-sm text-coral">{r.regionalNote}</p>}
              <a
                href={r.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent"
              >
                <ExternalLink size={16} className="shrink-0" /> Verify on FWC
              </a>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
