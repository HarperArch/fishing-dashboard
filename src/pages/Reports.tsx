import { useState } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { REPORT_SOURCES } from '../lib/reportSources';
import { useFishingReports, type RegionReport } from '../lib/useFishingReports';
import { Card, Chip, Notice, PageHeader } from '../components/ui';

function fmtDay(d: Date): string {
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// A date-only string parses as UTC midnight, which is the day before in
// Florida, so pin it to local time.
const fmtReportedOn = (date: string) => fmtDay(new Date(`${date}T00:00:00`));

function RegionSummary({ report }: { report: RegionReport }) {
  return (
    <div className="space-y-2">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-ink">{report.name}</h2>
          <Chip icon={<Sparkles size={14} />} className="bg-surface-2 text-ink">
            AI summary · {fmtDay(new Date(report.generatedAt))}
          </Chip>
        </div>
        <p className="text-sm leading-relaxed text-ink">{report.summary}</p>
        <p className="text-xs text-ink-muted">
          Written weekly from public reports. It can make mistakes, so check the linked sources.
        </p>
      </Card>
      {report.catches.map((c) => (
        <Card key={c.species}>
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-base font-semibold text-ink">{c.species}</h3>
            <p className="shrink-0 text-xs text-ink-muted">Posted {fmtReportedOn(c.reportedOn)}</p>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-ink">{c.detail}</p>
          <div className="mt-1">
            {c.sources.map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-11 items-center gap-2 text-sm text-accent underline"
              >
                <ExternalLink size={14} className="shrink-0" />
                <span className="truncate">{s.title}</span>
              </a>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

export function Reports() {
  const { activeSpot } = useAppState();
  const { data, error } = useFishingReports(activeSpot?.coords ?? null);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const reports = data?.reports ?? [];
  const spotRegion = data?.spotRegion ?? null;
  const selectedId = pickedId ?? spotRegion?.id ?? reports[0]?.id;
  const selected = reports.find((r) => r.id === selectedId);

  return (
    <div className="space-y-4">
      <PageHeader lead="What's biting" title="Fishing Reports" />

      {(reports.length > 1 || (reports.length === 1 && !selected)) && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1">
          {reports.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={r.id === selectedId}
              onClick={() => setPickedId(r.id)}
              className={`min-h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold ${
                r.id === selectedId ? 'bg-accent text-deep-950' : 'bg-surface text-ink'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>
      )}

      {error && <Notice tone="warn">Couldn't load this week's report. Check your connection and try again.</Notice>}
      {!data && !error && <Card className="text-sm text-ink-muted">Loading this week's report…</Card>}
      {data && !error && !selected && (
        <Notice>
          {spotRegion
            ? `There's no report for ${spotRegion.name} yet. New ones are written every Thursday morning.`
            : 'Reports cover the Florida coast. Save a spot there to get a weekly report for its area.'}
        </Notice>
      )}
      {selected && <RegionSummary report={selected} />}

      <section>
        <h2 className="mb-3 mt-6 text-lg font-semibold text-ink">More places to look</h2>
        <div className="space-y-2">
          {REPORT_SOURCES.map((r) => (
            <a key={r.url} href={r.url} target="_blank" rel="noreferrer" className="block rounded-card bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-base font-semibold text-ink">{r.name}</p>
                <ExternalLink size={18} className="mt-0.5 shrink-0 text-accent" />
              </div>
              <p className="mt-1.5 text-sm text-ink-muted">{r.description}</p>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
