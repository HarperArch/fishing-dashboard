import sharp from 'sharp';
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const svgPath = path.join(__dirname, 'icon.svg');
const outDir = path.join(root, 'public', 'icons');

mkdirSync(outDir, { recursive: true });

const sizes = [
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
  { name: 'icon-maskable-192.png', size: 192, maskable: true },
  { name: 'icon-maskable-512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon.png', size: 180 },
];

for (const { name, size, maskable } of sizes) {
  const pad = maskable ? Math.round(size * 0.1) : 0;
  await sharp(svgPath)
    .resize(size - pad * 2, size - pad * 2)
    .extend({
      top: pad,
      bottom: pad,
      left: pad,
      right: pad,
      background: maskable ? '#062028' : { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toFile(path.join(outDir, name));
  console.log('wrote', name);
}

// favicon
await sharp(svgPath).resize(32, 32).png().toFile(path.join(root, 'public', 'favicon.png'));
console.log('wrote favicon.png');
