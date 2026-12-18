import { randomUUID } from 'node:crypto';
import { del, put } from '@vercel/blob';
import { getSql, jsonResponse, errorResponse, parseImageDataUrl, requireUserId } from './_shared.js';

export const config = { runtime: 'nodejs' };

interface CatchRow {
  id: string;
  species: string;
  size_inches: number | null;
  weight_lbs: number | null;
  spot_id: string | null;
  gear_list_id: string | null;
  date: string;
  notes: string | null;
  photo_url: string | null;
  created_at: string;
}

function toCatch(row: CatchRow) {
  return {
    id: row.id,
    species: row.species,
    sizeInches: row.size_inches ?? undefined,
    weightLbs: row.weight_lbs ?? undefined,
    spotId: row.spot_id ?? undefined,
    gearListId: row.gear_list_id ?? undefined,
    date: row.date,
    notes: row.notes ?? undefined,
    photoUrl: row.photo_url ?? undefined,
  };
}

export async function GET(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const sql = getSql();
  const rows = (await sql`select * from catch_log where user_id = ${userId} order by created_at desc`) as CatchRow[];
  return jsonResponse(rows.map(toCatch));
}

export async function POST(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const body = await req.json().catch(() => null);
  if (!body?.species || !body?.date) {
    return errorResponse('species and date are required', 400);
  }

  let photoUrl: string | null = null;
  if (body.photoDataUrl) {
    const parsed = parseImageDataUrl(body.photoDataUrl);
    if (!parsed) {
      return errorResponse('photoDataUrl must be a base64 jpeg/png/gif/webp data URL', 400);
    }
    // Photos are readable by anyone with the URL, so it must not be guessable.
    const blob = await put(`catches/${randomUUID()}.${parsed.extension}`, parsed.buffer, {
      access: 'public',
      contentType: parsed.mediaType,
    });
    photoUrl = blob.url;
  }

  const sql = getSql();
  const rows = (await sql`
    insert into catch_log (species, size_inches, weight_lbs, spot_id, gear_list_id, date, notes, photo_url, user_id)
    values (
      ${body.species}, ${body.sizeInches ?? null}, ${body.weightLbs ?? null},
      ${body.spotId ?? null}, ${body.gearListId ?? null}, ${body.date}, ${body.notes ?? null}, ${photoUrl}, ${userId}
    )
    returning *
  `) as CatchRow[];
  return jsonResponse(toCatch(rows[0]), 201);
}

export async function DELETE(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return errorResponse('id query param is required', 400);
  const sql = getSql();
  const rows = (await sql`
    select photo_url from catch_log where id = ${id} and user_id = ${userId}
  `) as Pick<CatchRow, 'photo_url'>[];
  // Photo first: if this fails the catch is still there to retry, rather than
  // leaving a photo online that nothing points to.
  if (rows[0]?.photo_url) await del(rows[0].photo_url);
  await sql`delete from catch_log where id = ${id} and user_id = ${userId}`;
  return jsonResponse({ ok: true });
}
