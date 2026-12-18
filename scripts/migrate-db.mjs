import { neon } from '@neondatabase/serverless';
import { readFileSync, existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function loadEnvFile(filename) {
  const envPath = path.join(root, filename);
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

// .env.local (Vercel-pulled vars) takes precedence over .env, matching Vite's convention.
loadEnvFile('.env');
loadEnvFile('.env.local');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set (checked process.env, .env, .env.local).');
  console.error('Run `vercel env pull .env.local` after provisioning Neon, or set it manually.');
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

const GEAR_PRESET_TEMPLATES = [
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

const DEFAULT_SPOT = {
  name: 'Nassau Sound',
  type: 'inlet',
  lat: 30.502,
  lon: -81.436,
  notes: 'Placeholder spot — edit or delete and add your real go-to spots.',
};

console.log('Creating tables...');

await sql`create extension if not exists pgcrypto`;

await sql`
  create table if not exists spots (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    type text not null,
    lat double precision not null,
    lon double precision not null,
    notes text not null default '',
    created_at timestamptz not null default now(),
    user_id text
  )
`;

await sql`
  create table if not exists gear_lists (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    preset text not null,
    created_at timestamptz not null default now(),
    user_id text
  )
`;

await sql`
  create table if not exists gear_items (
    id uuid primary key default gen_random_uuid(),
    gear_list_id uuid not null references gear_lists(id) on delete cascade,
    label text not null,
    checked boolean not null default false
  )
`;

await sql`
  create table if not exists catch_log (
    id uuid primary key default gen_random_uuid(),
    species text not null,
    size_inches double precision,
    weight_lbs double precision,
    spot_id uuid references spots(id) on delete set null,
    gear_list_id uuid references gear_lists(id) on delete set null,
    date date not null,
    notes text,
    photo_url text,
    created_at timestamptz not null default now(),
    user_id text
  )
`;

// Upgrade path for the tables above when they already existed pre-auth —
// CREATE TABLE IF NOT EXISTS above won't retroactively add a column to a
// table that's already there. Ownership is enforced at the query level
// (every API call always filters/sets user_id), not by a DB constraint, so
// this stays nullable rather than requiring a backfill before it'll apply.
await sql`alter table spots add column if not exists user_id text`;
await sql`alter table gear_lists add column if not exists user_id text`;
await sql`alter table catch_log add column if not exists user_id text`;

await sql`
  create table if not exists user_prefs (
    user_id text primary key,
    selected_species text
  )
`;

await sql`
  create table if not exists regulations (
    id uuid primary key default gen_random_uuid(),
    species text not null,
    aliases jsonb not null default '[]'::jsonb,
    category text,
    bag_limit text not null,
    size_limit text not null,
    season text not null,
    gear_notes text,
    regional_notes text,
    waters text,
    source_page int not null,
    source_document text not null,
    as_of text,
    scientific_name text
  )
`;

// Upgrade path for the already-live regulations table — populated separately
// by scripts/enrich-regs-scientific-names.mjs, not backfilled here.
await sql`alter table regulations add column if not exists scientific_name text`;

// One row per region, replaced each week by api/weekly-reports.ts.
await sql`
  create table if not exists fishing_reports (
    region text primary key,
    summary text not null,
    catches jsonb not null default '[]'::jsonb,
    generated_at timestamptz not null default now()
  )
`;

// Daily counts behind the AI limits in api/_ai-limits.ts. user_id '*' is the
// whole app's total.
await sql`
  create table if not exists ai_usage (
    user_id text not null,
    kind text not null,
    day date not null,
    uses integer not null,
    primary key (user_id, kind, day)
  )
`;

console.log('Tables ready.');

const existingSpots = await sql`select count(*)::int as count from spots`;
if (existingSpots[0].count === 0) {
  await sql`
    insert into spots (name, type, lat, lon, notes)
    values (${DEFAULT_SPOT.name}, ${DEFAULT_SPOT.type}, ${DEFAULT_SPOT.lat}, ${DEFAULT_SPOT.lon}, ${DEFAULT_SPOT.notes})
  `;
  console.log('Seeded default spot.');
} else {
  console.log('Spots already seeded, skipping.');
}

const existingGearLists = await sql`select count(*)::int as count from gear_lists`;
if (existingGearLists[0].count === 0) {
  for (const template of GEAR_PRESET_TEMPLATES) {
    const rows = await sql`
      insert into gear_lists (name, preset) values (${template.name}, ${template.preset}) returning id
    `;
    const gearListId = rows[0].id;
    for (const label of template.items) {
      await sql`insert into gear_items (gear_list_id, label) values (${gearListId}, ${label})`;
    }
  }
  console.log(`Seeded ${GEAR_PRESET_TEMPLATES.length} preset gear lists.`);
} else {
  console.log('Gear lists already seeded, skipping.');
}

const regsPath = path.join(root, 'regulations', 'fl-saltwater-regs.json');
const existingRegs = await sql`select count(*)::int as count from regulations`;
if (existingRegs[0].count === 0 && existsSync(regsPath)) {
  const data = JSON.parse(readFileSync(regsPath, 'utf8'));
  for (const entry of data.entries ?? []) {
    await sql`
      insert into regulations (
        species, aliases, category, bag_limit, size_limit, season,
        gear_notes, regional_notes, waters, source_page, source_document, as_of
      ) values (
        ${entry.species}, ${JSON.stringify(entry.aliases ?? [])}, ${entry.category ?? null},
        ${entry.bagLimit}, ${entry.sizeLimit}, ${entry.season},
        ${entry.gearNotes ?? null}, ${entry.regionalNotes ?? null}, ${entry.waters ?? null},
        ${entry.sourcePage}, ${data.sourceDocument}, ${data.asOf ?? null}
      )
    `;
  }
  console.log(`Loaded ${data.entries.length} regulations entries.`);
} else if (existingRegs[0].count > 0) {
  console.log('Regulations already loaded, skipping.');
} else {
  console.log(`No ${path.relative(root, regsPath)} found, skipping regulations load.`);
}

console.log('Done.');
