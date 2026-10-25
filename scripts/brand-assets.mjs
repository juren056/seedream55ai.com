import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// Website icons only: retain the owner's approved raster artwork.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const master = path.join(publicDir, 'brand/seedream-icon-master.png');
const navy = '#03091e';
const brand = await readFile(path.join(root, 'src/config/brand.ts'), 'utf8');
const version = brand.match(/BRAND_ASSET_VERSION\s*=\s*'([^']+)'/)?.[1];
if (!version) throw new Error('Missing brand asset cache version');
await mkdir(publicDir, { recursive: true });

async function png(size, opaque = false) {
  let image = sharp(master).resize(size, size);
  if (opaque) image = image.flatten({ background: navy });
  return image.png().toBuffer();
}

const faviconSizes = [16, 24, 32, 48, 64, 96, 128, 256];
const faviconPngs = [];
for (const size of faviconSizes) {
  const data = await png(size);
  faviconPngs.push(data);
  await writeFile(path.join(publicDir, `favicon-${size}x${size}.png`), data);
}
for (const size of [144, 192, 384, 512, 1024]) {
  await writeFile(path.join(publicDir, `icon-${size}.png`), await png(size));
}
const logo = await png(512);
await writeFile(path.join(publicDir, 'logo.png'), logo);
const wrapper = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><title>Seedream double leaf and star</title><image width="512" height="512" href="data:image/png;base64,${logo.toString('base64')}"/></svg>\n`;
for (const name of ['logo.svg', 'favicon.svg']) {
  await writeFile(path.join(publicDir, name), wrapper);
}
for (const size of [120, 152, 167, 180]) {
  const name =
    size === 180
      ? 'apple-touch-icon.png'
      : `apple-touch-icon-${size}x${size}.png`;
  await writeFile(path.join(publicDir, name), await png(size, true));
}
for (const size of [192, 512]) {
  const artSize = Math.floor((size * 0.8) / Math.sqrt(2));
  const art = await png(artSize);
  const offset = Math.floor((size - artSize) / 2);
  const data = await sharp({
    create: { width: size, height: size, channels: 3, background: navy },
  })
    .composite([{ input: art, left: offset, top: offset }])
    .png()
    .toBuffer();
  await writeFile(path.join(publicDir, `icon-maskable-${size}.png`), data);
}
await writeFile(
  path.join(publicDir, 'mstile-150x150.png'),
  await png(150, true)
);

// Real multi-resolution ICO, including the earlier installed 96px entry.
const header = Buffer.alloc(6);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(faviconSizes.length, 4);
let offset = 6 + 16 * faviconSizes.length;
const entries = faviconSizes.map((size, index) => {
  const entry = Buffer.alloc(16);
  entry[0] = size % 256;
  entry[1] = size % 256;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(faviconPngs[index].length, 8);
  entry.writeUInt32LE(offset, 12);
  offset += faviconPngs[index].length;
  return entry;
});
await writeFile(
  path.join(publicDir, 'favicon.ico'),
  Buffer.concat([header, ...entries, ...faviconPngs])
);

await writeFile(
  path.join(publicDir, 'site.webmanifest'),
  JSON.stringify(
    {
      id: '/',
      name: 'Seedream 5.5 AI',
      short_name: 'Seedream',
      description: 'AI image creation and editing',
      lang: 'en',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      theme_color: navy,
      background_color: navy,
      icons: [
        ...[192, 512].map((size) => ({
          src: `/icon-${size}.png?v=${version}`,
          sizes: `${size}x${size}`,
          type: 'image/png',
          purpose: 'any',
        })),
        ...[192, 512].map((size) => ({
          src: `/icon-maskable-${size}.png?v=${version}`,
          sizes: `${size}x${size}`,
          type: 'image/png',
          purpose: 'maskable',
        })),
      ],
    },
    null,
    2
  ) + '\n'
);
await writeFile(
  path.join(publicDir, 'browserconfig.xml'),
  `<?xml version="1.0" encoding="utf-8"?><browserconfig><msapplication><tile><square150x150logo src="/mstile-150x150.png"/><TileColor>${navy}</TileColor></tile></msapplication></browserconfig>\n`
);
console.log('Exported website icons from the approved Seedream PNG.');
