import { handleSchedule } from '@vercel/schedules';
import { getSql } from './_shared.js';
import { regionFor, type Region } from './_regions.js';
import { generateReport } from './_generate-report.js';

export const config = { runtime: 'nodejs' };

// Private function: only the weekly schedule in vercel.json can call it.
// Each region costs real money to write, so it only covers regions where
// someone has a saved spot, and skips any written in the last 3 days in case
// a run is delivered twice.
export const POST = handleSchedule(async () => {
  const sql = getSql();
  const [spots, fresh] = await Promise.all([
    sql`select distinct lat, lon from spots`,
    sql`select region from fishing_reports where generated_at > now() - interval '3 days'`,
  ]);

  const regions = new Map<string, Region>();
  for (const s of spots) {
    const region = regionFor(s.lat, s.lon);
    if (region) regions.set(region.id, region);
  }
  for (const r of fresh) regions.delete(r.region);

  const results = await Promise.allSettled(
    [...regions.values()].map(async (region) => {
      const report = await generateReport(region);
      await sql`
        insert into fishing_reports (region, summary, catches, generated_at)
        values (${region.id}, ${report.summary}, ${JSON.stringify(report.catches)}::jsonb, now())
        on conflict (region) do update
          set summary = excluded.summary, catches = excluded.catches, generated_at = excluded.generated_at
      `;
    })
  );

  // A failed region keeps last week's report. Throwing marks the run as
  // failed in Vercel's schedule history.
  const failures = results.filter((r) => r.status === 'rejected');
  for (const f of failures) console.error('weekly-reports region failed', f.reason);
  if (failures.length > 0) throw new Error(`${failures.length} of ${results.length} regional reports failed`);
});
