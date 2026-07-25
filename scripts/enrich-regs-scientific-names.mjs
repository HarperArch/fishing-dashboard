import Anthropic from '@anthropic-ai/sdk';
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
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY is not set (checked process.env, .env, .env.local).');
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const rows = await sql`select id, species from regulations order by species`;
console.log(`Found ${rows.length} regulations rows.`);

const RESULT_SCHEMA = {
  type: 'object',
  properties: {
    mappings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          species: { type: 'string', description: 'Exact species text as given in the input list' },
          scientificName: { type: 'string', description: 'Scientific (Latin binomial) name' },
        },
        required: ['species', 'scientificName'],
        additionalProperties: false,
      },
    },
  },
  required: ['mappings'],
  additionalProperties: false,
};

const SYSTEM_PROMPT = `You are a marine biology reference. For each Florida saltwater species/regulation entry name given, provide its scientific (Latin binomial) name. Some entries are regional variants of the same species (differently worded entries for the same fish under different regional regulations) — give those the same scientific name. Return exactly one output entry per input entry, preserving the input species text exactly as given (including any regional/qualifier text in parentheses).`;

const speciesList = rows.map((r) => r.species);

console.log('Asking Claude for scientific names...');
const message = await client.messages.create({
  model: 'claude-sonnet-5',
  max_tokens: 16000,
  output_config: {
    effort: 'medium',
    format: { type: 'json_schema', schema: RESULT_SCHEMA },
  },
  system: SYSTEM_PROMPT,
  messages: [
    {
      role: 'user',
      content: `Species list (${speciesList.length} entries):\n${JSON.stringify(speciesList, null, 2)}`,
    },
  ],
});

const textBlock = message.content.find((b) => b.type === 'text');
if (!textBlock) {
  console.error('No text response from the model.');
  process.exit(1);
}

let parsed;
try {
  parsed = JSON.parse(textBlock.text);
} catch (err) {
  console.error('Failed to parse the model response as JSON:', err.message);
  console.error(textBlock.text.slice(0, 2000));
  process.exit(1);
}

const mappings = parsed.mappings ?? [];
const bySpecies = new Map(mappings.map((m) => [m.species, m.scientificName]));

let updated = 0;
let missing = 0;
for (const row of rows) {
  const scientificName = bySpecies.get(row.species);
  if (!scientificName) {
    console.warn(`  No scientific name returned for "${row.species}" — skipping.`);
    missing++;
    continue;
  }
  await sql`update regulations set scientific_name = ${scientificName} where id = ${row.id}`;
  updated++;
}

console.log(`Updated ${updated} rows (${missing} missing).`);
