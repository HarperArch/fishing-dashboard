import { getSql, jsonResponse, requireUserId } from './_shared.js';

export const config = { runtime: 'nodejs' };

interface RegulationRow {
  id: string;
  species: string;
  aliases: string[];
  category: string | null;
  bag_limit: string;
  size_limit: string;
  season: string;
  gear_notes: string | null;
  regional_notes: string | null;
  waters: string | null;
  source_page: number;
  source_document: string;
  as_of: string | null;
}

function toRegulation(row: RegulationRow) {
  return {
    id: row.id,
    species: row.species,
    aliases: row.aliases,
    category: row.category ?? undefined,
    bagLimit: row.bag_limit,
    sizeLimit: row.size_limit,
    season: row.season,
    gearNotes: row.gear_notes ?? undefined,
    regionalNotes: row.regional_notes ?? undefined,
    waters: row.waters ?? undefined,
    sourcePage: row.source_page,
    sourceDocument: row.source_document,
    asOf: row.as_of ?? undefined,
  };
}

export async function GET(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const sql = getSql();
  const rows = (await sql`select * from regulations order by species`) as RegulationRow[];
  return jsonResponse(rows.map(toRegulation));
}
