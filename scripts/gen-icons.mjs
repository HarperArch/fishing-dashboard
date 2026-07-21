import sharp from 'sharp';
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const sourcePath = path.join(__dirname, 'icon-source', '7034C602-96DC-4265-A88E-8410E7008878_1_201_a.jpeg');
const outDir = path.join(root, 'public', 'icons');

mkdirSync(outDir, { recursive: true });

const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };

async function squareOnWhite(size, contentFraction) {
  const contentSize = Math.round(size * contentFraction);
  const resized = await sharp(sourcePath)
    .resize(contentSize, contentSize, { fit: 'contain', background: WHITE })
    .toBuffer();

  const pad = Math.round((size - contentSize) / 2);
  return sharp({
    create: { width: size, height: size, channels: 4, background: WHITE },
  })
    .composite([{ input: resized, top: pad, left: pad }])
    .png()
    .toBuffer();
}

const jobs = [
  { name: 'icon-192.png', size: 192, contentFraction: 0.92 },
  { name: 'icon-512.png', size: 512, contentFraction: 0.92 },
  // maskable: keep content inside the ~80% safe-zone circle
  { name: 'icon-maskable-192.png', size: 192, contentFraction: 0.72 },
  { name: 'icon-maskable-512.png', size: 512, contentFraction: 0.72 },
  { name: 'apple-touch-icon.png', size: 180, contentFraction: 0.9 },
];

for (const { name, size, contentFraction } of jobs) {
  const buf = await squareOnWhite(size, contentFraction);
  await sharp(buf).toFile(path.join(outDir, name));
  console.log('wrote', name);
}

const favicon = await squareOnWhite(32, 0.92);
await sharp(favicon).toFile(path.join(root, 'public', 'favicon.png'));
console.log('wrote favicon.png');
