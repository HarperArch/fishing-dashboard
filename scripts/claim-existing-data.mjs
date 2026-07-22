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

loadEnvFile('.env');
loadEnvFile('.env.local');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set (checked process.env, .env, .env.local).');
  process.exit(1);
}

const clerkUserId = process.argv[2];
if (!clerkUserId) {
  console.error('Usage: node scripts/claim-existing-data.mjs <clerk-user-id>');
  console.error('Find your user id in the Clerk dashboard, or from useUser() in the app after signing in.');
  process.exit(1);
}
if (!clerkUserId.startsWith('user_')) {
  console.error(`"${clerkUserId}" doesn't look like a Clerk user id (expected it to start with "user_"). Double-check and rerun.`);
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

console.log(`Claiming unowned rows for ${clerkUserId}...`);

const spots = await sql`update spots set user_id = ${clerkUserId} where user_id is null returning id`;
console.log(`  spots: ${spots.length}`);

const gearLists = await sql`update gear_lists set user_id = ${clerkUserId} where user_id is null returning id`;
console.log(`  gear_lists: ${gearLists.length}`);

const catches = await sql`update catch_log set user_id = ${clerkUserId} where user_id is null returning id`;
console.log(`  catch_log: ${catches.length}`);

console.log('Done.');
