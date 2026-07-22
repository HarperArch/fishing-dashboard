import { getSql, jsonResponse, errorResponse, requireUserId } from './_shared.js';

export const config = { runtime: 'nodejs' };

interface SpotRow {
  id: string;
  name: string;
  type: string;
  lat: number;
  lon: number;
  notes: string;
  created_at: string;
}

function toSpot(row: SpotRow) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    coords: { lat: row.lat, lon: row.lon },
    notes: row.notes,
    createdAt: row.created_at,
  };
}

export async function GET(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const sql = getSql();
  const rows = (await sql`select * from spots where user_id = ${userId} order by created_at`) as SpotRow[];
  return jsonResponse(rows.map(toSpot));
}

export async function POST(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const body = await req.json().catch(() => null);
  if (!body?.name || !body?.type || !body?.coords) {
    return errorResponse('name, type, and coords are required', 400);
  }
  const sql = getSql();
  const rows = (await sql`
    insert into spots (name, type, lat, lon, notes, user_id)
    values (${body.name}, ${body.type}, ${body.coords.lat}, ${body.coords.lon}, ${body.notes ?? ''}, ${userId})
    returning *
  `) as SpotRow[];
  return jsonResponse(toSpot(rows[0]), 201);
}

export async function PATCH(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return errorResponse('id query param is required', 400);
  const body = await req.json().catch(() => null);
  if (!body?.name || !body?.type || !body?.coords) {
    return errorResponse('name, type, and coords are required', 400);
  }
  const sql = getSql();
  const rows = (await sql`
    update spots
    set name = ${body.name}, type = ${body.type}, lat = ${body.coords.lat}, lon = ${body.coords.lon}, notes = ${body.notes ?? ''}
    where id = ${id} and user_id = ${userId}
    returning *
  `) as SpotRow[];
  if (rows.length === 0) return errorResponse('Spot not found', 404);
  return jsonResponse(toSpot(rows[0]));
}

export async function DELETE(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return errorResponse('id query param is required', 400);
  const sql = getSql();
  await sql`delete from spots where id = ${id} and user_id = ${userId}`;
  return jsonResponse({ ok: true });
}
