import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const home = await readFile('src/blocks/seedream-home.tsx', 'utf8');
const route = await readFile('src/routes/index.tsx', 'utf8');
assert.deepEqual(
  JSON.parse(await readFile('src/config/verified-evidence.json', 'utf8')),
  JSON.parse(await readFile('public/evidence/2026-10-13/results.json', 'utf8')),
  'Evidence source snapshot must retain the original published facts'
);
assert(
  route.includes('<SeedreamHome'),
  'Homepage route must render SeedreamHome'
);
for (const name of [
  'SeedreamHeader',
  'SeedreamHero',
  'BananaGenerator',
  'HomepageShowcaseCarousel',
  'SeedreamFeatures',
  'SeedreamUseCases',
  'SeedreamSteps',
  'SeedreamPricing',
  'SeedreamFaq',
  'SeedreamFooter',
]) {
  assert(home.includes(`<${name}`), `Missing homepage section: ${name}`);
}
assert(home.includes('presentation="seedream"'), 'Missing opt-in presentation');
assert(
  home.includes('siteTests={[]}'),
  'Do not mislabel illustrative art as verified API results'
);
assert(
  !/target_full|section_layout_guide|01_reference/.test(home),
  'Reference screenshot must not become page content'
);
for (const file of [
  'src/config/pricing.ts',
  'src/config/creative-studio.ts',
  'src/modules/images/service.ts',
  'src/routes/api/studio/run.ts',
  'src/routes/api/studio/preflight.ts',
  'src/routes/api/payment/checkout.ts',
  'src/modules/payment/service.ts',
  'src/modules/credits/service.ts',
]) {
  const committed = execFileSync('git', ['show', `HEAD:${file}`]);
  assert(
    committed.equals(await readFile(file)),
    `Protected business logic changed: ${file}`
  );
}
for (const [provided, installed] of [
  ['seedream55-mark-transparent.png', 'brand/seedream55-mark.png'],
  ...[
    'favicon.ico',
    'favicon-16x16.png',
    'favicon-32x32.png',
    'favicon-48x48.png',
    'favicon-96x96.png',
    'apple-touch-icon.png',
    'icon-192.png',
    'icon-512.png',
  ].map((name) => [name, name]),
]) {
  assert(
    (await readFile(`design/seedream55/02_brand_assets/${provided}`)).equals(
      await readFile(`public/${installed}`)
    ),
    `Provided artwork changed: ${installed}`
  );
}
if (process.argv.includes('--built')) {
  const index = process.argv.indexOf('--public-dir');
  const directory =
    index < 0
      ? path.resolve(process.env.NITRO_OUTPUT_DIR || '.output', 'public')
      : path.resolve(process.argv[index + 1]);
  for (const file of [
    'brand/seedream55-mark.png',
    'favicon.ico',
    'icon-512.png',
    'site.webmanifest',
  ]) {
    assert(
      (await readFile(`public/${file}`)).equals(
        await readFile(path.join(directory, file))
      ),
      `Build asset mismatch: ${file}`
    );
  }
  const htmlPath = path.join(directory, 'index.html');
  if (existsSync(htmlPath)) {
    const html = await readFile(htmlPath, 'utf8');
    for (const marker of [
      'seedream-page',
      'sd-hero',
      'id="inspiration"',
      'id="features"',
      'id="use-cases"',
      'id="how-it-works"',
      'id="pricing"',
      'id="faq"',
    ])
      assert(html.includes(marker), `Built homepage missing ${marker}`);
  }
}
console.log(
  'Seedream homepage composition, exact supplied artwork and protected business logic verified. Nano Banana historical baseline was not modified.'
);
