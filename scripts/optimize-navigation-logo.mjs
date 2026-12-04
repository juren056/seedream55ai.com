import fs from 'node:fs/promises';
import sharp from 'sharp';

// Deterministic size/encoding optimization; no redraw of the approved mark.
const svg = await fs.readFile('public/logo.svg', 'utf8');
const match = svg.match(/data:image\/png;base64,([^"']+)/);
if (!match) throw new Error('Original logo bitmap not found');
await sharp(Buffer.from(match[1], 'base64'))
  .resize(192, 192, { fit: 'contain' })
  .webp({ lossless: true })
  .toFile('public/brand/seedream55-mark.webp');
console.log((await fs.stat('public/brand/seedream55-mark.webp')).size);
