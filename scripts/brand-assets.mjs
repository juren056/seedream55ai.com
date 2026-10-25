import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Install the owner's delivered files without regenerating any artwork.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const input = path.join(root, 'design/seedream55/02_brand_assets');
const output = path.join(root, 'public');
await mkdir(path.join(output, 'brand'), { recursive: true });
for (const name of [
  'favicon.ico',
  'favicon-16x16.png',
  'favicon-32x32.png',
  'favicon-48x48.png',
  'favicon-96x96.png',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
]) {
  await copyFile(path.join(input, name), path.join(output, name));
}
await copyFile(
  path.join(input, 'seedream55-mark-transparent.png'),
  path.join(output, 'brand/seedream55-mark.png')
);
await copyFile(path.join(input, 'icon-512.png'), path.join(output, 'logo.png'));
for (const [name, source, size] of [
  ['logo.svg', 'seedream55-mark-256.png', 256],
  ['favicon.svg', 'favicon-96x96.png', 96],
]) {
  const png = await readFile(path.join(input, source));
  await writeFile(
    path.join(output, name),
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><title>Seedream double leaf and star</title><image width="${size}" height="${size}" href="data:image/png;base64,${png.toString('base64')}"/></svg>\n`
  );
}
const brand = await readFile(path.join(root, 'src/config/brand.ts'), 'utf8');
const version = brand.match(/BRAND_ASSET_VERSION\s*=\s*'([^']+)'/)?.[1];
if (!version) throw new Error('Missing brand cache version');
await writeFile(
  path.join(output, 'site.webmanifest'),
  JSON.stringify(
    {
      id: '/',
      name: 'Seedream 5.5',
      short_name: 'Seedream',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      theme_color: '#03101f',
      background_color: '#020a17',
      icons: [192, 512].map((size) => ({
        src: `/icon-${size}.png?v=${version}`,
        sizes: `${size}x${size}`,
        type: 'image/png',
        purpose: 'any',
      })),
    },
    null,
    2
  ) + '\n'
);
console.log(
  'Installed supplied Seedream icons and transparent mark without changing the artwork.'
);
