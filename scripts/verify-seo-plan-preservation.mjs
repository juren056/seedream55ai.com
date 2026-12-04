import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

const baseline = JSON.parse(
  await readFile('.artifacts/seo-plan-20261202/metadata-before.json', 'utf8')
);
const changes = [];
for (const [file, before] of Object.entries(baseline)) {
  const html = await readFile('.output/public/' + file, 'utf8');
  const after = {
    title: html.match(/<title>([\s\S]*?)<\/title>/)?.[1],
    h1: [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1]),
    seo: [...html.matchAll(/<(?:meta|link)\b[^>]*>/g)]
      .map((m) => m[0])
      .filter((s) =>
        /canonical|hreflang|name="(?:description|robots|googlebot)"/.test(s)
      ),
  };
  if (JSON.stringify(before) !== JSON.stringify(after)) changes.push(file);
}
assert.deepEqual(
  changes,
  [],
  'Existing title, H1, description, canonical, robots or hreflang changed'
);
const html = await readFile(
  '.output/public/ai-christmas-photo-generator.html',
  'utf8'
);
assert(html.includes('AI Christmas Photo Generator'));
assert(
  html.includes(
    'rel="canonical" href="https://seedream55ai.com/ai-christmas-photo-generator"'
  )
);
assert(!/hreflang="(?:zh-Hans|ja|es)"/.test(html));
assert.equal((html.match(/<h1\b/g) || []).length, 1);
const sitemap = await readFile('.output/public/sitemap.xml', 'utf8');
assert.equal(
  (
    sitemap.match(
      /<loc>https:\/\/seedream55ai.com\/ai-christmas-photo-generator<\/loc>/g
    ) || []
  ).length,
  1
);
assert(!sitemap.includes('/zh/ai-christmas-photo-generator'));
assert(!sitemap.includes('/ja/ai-christmas-photo-generator'));
assert(!sitemap.includes('/es/ai-christmas-photo-generator'));
const result = {
  existingPages: Object.keys(baseline).length,
  changedMetadata: changes,
  newEnglishPage: true,
};
await writeFile(
  '.artifacts/seo-plan-20261202/metadata-verification.json',
  JSON.stringify(result, null, 2)
);
console.log(result);
