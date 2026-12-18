import { getSql, jsonResponse, requireUserId } from './_shared.js';
import { REGIONS, regionFor } from './_regions.js';
import type { ReportedCatch } from './_generate-report.js';

export const config = { runtime: 'nodejs' };

interface ReportRow {
  region: string;
  summary: string;
  catches: ReportedCatch[];
  generated_at: string;
}

/** Every region's latest report, plus which region the given spot is in. */
export async function GET(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const params = new URL(req.url).searchParams;
  const lat = parseFloat(params.get('lat') ?? '');
  const lon = parseFloat(params.get('lon') ?? '');
  const region = Number.isFinite(lat) && Number.isFinite(lon) ? regionFor(lat, lon) : null;

  const sql = getSql();
  const rows = (await sql`select region, summary, catches, generated_at from fishing_reports`) as ReportRow[];
  const byRegion = new Map(rows.map((r) => [r.region, r]));

  return jsonResponse({
    spotRegion: region && { id: region.id, name: region.name },
    reports: REGIONS.flatMap(({ id, name }) => {
      const row = byRegion.get(id);
      return row ? [{ id, name, summary: row.summary, catches: row.catches, generatedAt: row.generated_at }] : [];
    }),
  });
}
