import { getSql, jsonResponse, errorResponse, requireUserId } from './_shared.js';

export const config = { runtime: 'nodejs' };

interface UserPrefsRow {
  user_id: string;
  selected_species: string | null;
}

export async function GET(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const sql = getSql();
  const rows = (await sql`select * from user_prefs where user_id = ${userId}`) as UserPrefsRow[];
  return jsonResponse({ selectedSpecies: rows[0]?.selected_species ?? null });
}

export async function PATCH(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const body = await req.json().catch(() => null);
  if (body === null || !('selectedSpecies' in body)) {
    return errorResponse('selectedSpecies is required', 400);
  }
  const selectedSpecies: string | null = body.selectedSpecies;

  const sql = getSql();
  await sql`
    insert into user_prefs (user_id, selected_species) values (${userId}, ${selectedSpecies})
    on conflict (user_id) do update set selected_species = excluded.selected_species
  `;
  return jsonResponse({ selectedSpecies });
}
