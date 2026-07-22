import Anthropic from '@anthropic-ai/sdk';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outPath = path.join(root, 'regulations', 'fl-saltwater-regs.json');

function loadEnvFile() {
  const envPath = path.join(root, '.env');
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
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadEnvFile();

const pdfArg = process.argv[2];
if (!pdfArg) {
  console.error('Usage: node scripts/extract-regs.mjs <path-to-pdf>');
  console.error('(drag the PDF file into the terminal to auto-fill its path)');
  process.exit(1);
}

const pdfPath = path.resolve(pdfArg);
if (!existsSync(pdfPath)) {
  console.error(`No such file: ${pdfPath}`);
  process.exit(1);
}

if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY is not set (checked process.env and .env).');
  process.exit(1);
}

const SYSTEM_PROMPT = `You extract structured data from Florida saltwater fishing regulations pamphlets published by the FWC. Go through the entire document and produce one entry per species (or species group / regional variant, if the pamphlet lists separate rules for the same species in different waters) covering every species/rule the document contains — not just a subset. Be thorough and exact: copy bag limits, size limits, and season/closure dates precisely as printed, including units (total length vs fork length) and any slot ranges. Note the page each entry came from.`;

const ENTRY_SCHEMA = {
  type: 'object',
  properties: {
    species: { type: 'string', description: 'Common name as printed in the pamphlet' },
    aliases: { type: 'array', items: { type: 'string' } },
    category: { type: 'string', description: 'Pamphlet grouping this falls under, e.g. "Snapper", "Grouper", if present' },
    bagLimit: { type: 'string' },
    sizeLimit: { type: 'string' },
    season: { type: 'string' },
    gearNotes: { type: 'string' },
    regionalNotes: { type: 'string' },
    waters: { type: 'string', description: 'State/federal or regional water distinction, if the pamphlet notes one' },
    sourcePage: { type: 'integer' },
  },
  required: ['species', 'bagLimit', 'sizeLimit', 'season', 'sourcePage'],
  additionalProperties: false,
};

console.log(`Reading ${pdfPath}...`);
const pdfBase64 = readFileSync(pdfPath).toString('base64');

console.log('Sending to Claude for extraction (this can take a minute for a large pamphlet)...');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const message = await client.messages.stream({
  model: 'claude-sonnet-5',
  max_tokens: 64000,
  output_config: {
    effort: 'high',
    format: {
      type: 'json_schema',
      schema: {
        type: 'object',
        properties: {
          asOf: { type: 'string', description: 'Edition/effective date printed on the cover or intro page' },
          entries: { type: 'array', items: ENTRY_SCHEMA },
        },
        required: ['entries'],
        additionalProperties: false,
      },
    },
  },
  system: SYSTEM_PROMPT,
  messages: [
    {
      role: 'user',
      content: [
        { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdfBase64 } },
        { type: 'text', text: 'Extract every species regulation entry from this document.' },
      ],
    },
  ],
});

const finalMessage = await message.finalMessage();

const textBlock = finalMessage.content.find((b) => b.type === 'text');
if (!textBlock) {
  console.error('No text response from the model.');
  process.exit(1);
}

if (finalMessage.stop_reason === 'max_tokens') {
  console.error(`Response was cut off at max_tokens (used ${finalMessage.usage.output_tokens} output tokens). Raise max_tokens in the script and rerun.`);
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

const output = {
  sourceDocument: path.basename(pdfPath),
  asOf: parsed.asOf ?? null,
  extractedOn: new Date().toISOString(),
  entries: parsed.entries ?? [],
};

writeFileSync(outPath, JSON.stringify(output, null, 2) + '\n');
console.log(`Wrote ${path.relative(root, outPath)} (${output.entries.length} entries)`);
