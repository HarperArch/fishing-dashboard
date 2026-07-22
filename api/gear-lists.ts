import { getSql, jsonResponse, errorResponse, requireUserId } from './_shared.js';

export const config = { runtime: 'nodejs' };

interface GearListRow {
  id: string;
  name: string;
  preset: string;
}

interface GearItemRow {
  id: string;
  gear_list_id: string;
  label: string;
  checked: boolean;
}

// Seeded for every brand-new user on their first gear-lists request — same
// starting point migrate-db.mjs gives the very first (pre-auth) account.
const GEAR_PRESET_TEMPLATES: { name: string; preset: string; items: string[] }[] = [
  {
    name: 'Inshore / Flats',
    preset: 'inshore-flats',
    items: [
      '7ft medium spinning rod',
      '2500-3000 series reel, 10-15lb braid',
      '20-30lb fluorocarbon leader',
      'Live shrimp / pilchards or paddle-tail jigs',
      'Push pole or trolling motor charged',
      'Polarized sunglasses',
      'Wading boots (if wading flats)',
      'Landing net',
    ],
  },
  {
    name: 'Surf Fishing',
    preset: 'surf',
    items: [
      '9-12ft surf rod + spinning reel',
      'Pyramid sinkers (2-5oz)',
      'Pompano rigs / fish-finder rigs',
      'Sand flea rake or live shrimp',
      'Sand spike (rod holder)',
      'Cooler with ice for catch',
      'Beach cart for gear',
      'Sunscreen / hat',
    ],
  },
  {
    name: 'Intercoastal / Dock',
    preset: 'intercoastal-dock',
    items: [
      '7ft medium-light spinning rod',
      '20lb braid, 20lb fluoro leader',
      'Jig heads + soft plastics',
      'Live shrimp bucket + aerator',
      'Small landing net',
      'Headlamp (for night dock fishing)',
      'Pliers / dehooker',
    ],
  },
  {
    name: 'Offshore / Inlet',
    preset: 'offshore-inlet',
    items: [
      '30-50lb conventional or spinning setup',
      'Heavy jigs / bucktails for current',
      'Wire or heavy fluoro leader',
      'Gaff or large net',
      'Life jackets / PFDs for all aboard',
      'VHF radio',
      'Bilge check + fuel plan',
      'Chum block (if planned)',
    ],
  },
  {
    name: 'Tarpon / Big Game',
    preset: 'tarpon-big-game',
    items: [
      '7-8ft heavy rod, 6000-8000 reel',
      '50-80lb braid, 60-100lb fluoro leader',
      '6/0-8/0 circle hooks',
      'Live crabs or large pinfish',
      'Bump board / measuring tape',
      'Fighting belt/harness',
      'Camera ready for quick release photo',
    ],
  },
];

async function seedPresetsForUser(sql: ReturnType<typeof getSql>, userId: string) {
  for (const template of GEAR_PRESET_TEMPLATES) {
    const rows = (await sql`
      insert into gear_lists (name, preset, user_id) values (${template.name}, ${template.preset}, ${userId}) returning id
    `) as { id: string }[];
    const gearListId = rows[0].id;
    for (const label of template.items) {
      await sql`insert into gear_items (gear_list_id, label) values (${gearListId}, ${label})`;
    }
  }
}

export async function GET(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const sql = getSql();
  let lists = (await sql`select * from gear_lists where user_id = ${userId} order by created_at`) as GearListRow[];

  if (lists.length === 0) {
    await seedPresetsForUser(sql, userId);
    lists = (await sql`select * from gear_lists where user_id = ${userId} order by created_at`) as GearListRow[];
  }

  const items = (await sql`
    select gi.* from gear_items gi
    join gear_lists gl on gl.id = gi.gear_list_id
    where gl.user_id = ${userId}
    order by gi.label
  `) as GearItemRow[];

  const result = lists.map((list) => ({
    id: list.id,
    name: list.name,
    preset: list.preset,
    items: items
      .filter((item) => item.gear_list_id === list.id)
      .map((item) => ({ id: item.id, label: item.label, checked: item.checked })),
  }));
  return jsonResponse(result);
}

export async function POST(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const body = await req.json().catch(() => null);
  if (!body?.name) return errorResponse('name is required', 400);
  const sql = getSql();
  const rows = (await sql`
    insert into gear_lists (name, preset, user_id) values (${body.name}, 'custom', ${userId}) returning *
  `) as GearListRow[];
  return jsonResponse({ id: rows[0].id, name: rows[0].name, preset: rows[0].preset, items: [] }, 201);
}

export async function PATCH(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return errorResponse('id query param is required', 400);
  const body = await req.json().catch(() => null);
  if (!body?.name) return errorResponse('name is required', 400);
  const sql = getSql();
  const rows = (await sql`
    update gear_lists set name = ${body.name} where id = ${id} and user_id = ${userId} returning *
  `) as GearListRow[];
  if (rows.length === 0) return errorResponse('Gear list not found', 404);
  return jsonResponse(rows[0]);
}

export async function DELETE(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return errorResponse('id query param is required', 400);
  const sql = getSql();
  await sql`delete from gear_lists where id = ${id} and user_id = ${userId}`;
  return jsonResponse({ ok: true });
}
