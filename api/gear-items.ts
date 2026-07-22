import { getSql, jsonResponse, errorResponse, requireUserId } from './_shared.js';

export const config = { runtime: 'nodejs' };

interface GearItemRow {
  id: string;
  label: string;
  checked: boolean;
}

export async function POST(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const body = await req.json().catch(() => null);
  if (!body?.gearListId || !body?.label) {
    return errorResponse('gearListId and label are required', 400);
  }
  const sql = getSql();

  // gear_items has no user_id of its own — ownership is via its parent list.
  const owns = (await sql`select id from gear_lists where id = ${body.gearListId} and user_id = ${userId}`) as { id: string }[];
  if (owns.length === 0) return errorResponse('Gear list not found', 404);

  const rows = (await sql`
    insert into gear_items (gear_list_id, label) values (${body.gearListId}, ${body.label}) returning *
  `) as GearItemRow[];
  return jsonResponse({ id: rows[0].id, label: rows[0].label, checked: rows[0].checked }, 201);
}

export async function PATCH(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return errorResponse('id query param is required', 400);
  const sql = getSql();
  const rows = (await sql`
    update gear_items set checked = not checked
    where id = ${id} and gear_list_id in (select id from gear_lists where user_id = ${userId})
    returning *
  `) as GearItemRow[];
  if (rows.length === 0) return errorResponse('Gear item not found', 404);
  return jsonResponse({ id: rows[0].id, label: rows[0].label, checked: rows[0].checked });
}

export async function DELETE(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return errorResponse('id query param is required', 400);
  const sql = getSql();
  await sql`
    delete from gear_items
    where id = ${id} and gear_list_id in (select id from gear_lists where user_id = ${userId})
  `;
  return jsonResponse({ ok: true });
}
