import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

const root = '.artifacts/prompt-keywords-20261203';
const baseline = JSON.parse(
  await readFile(root + '/metadata-before.json', 'utf8')
);
const allowed = new Set([
  'prompts.html',
  'zh/prompts.html',
  'ja/prompts.html',
  'es/prompts.html',
]);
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
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    changes.push(file);
    assert(allowed.has(file), `Unexpected SEO change: ${file}`);
    const structural = (a) =>
      a.seo.filter((s) => !/name="description"/.test(s));
    assert.deepEqual(
      structural(before),
      structural(after),
      `Indexing changed: ${file}`
    );
  }
}
const html = await readFile('.output/public/christmas-ai-prompts.html', 'utf8');
const generator = await readFile(
  '.output/public/ai-christmas-photo-generator.html',
  'utf8'
);
assert(
  generator.includes('id="tool-generator"'),
  'Generator handoff anchor must exist'
);
assert.equal((html.match(/<h1\b/g) || []).length, 1);
assert(
  html.includes(
    'rel="canonical" href="https://seedream55ai.com/christmas-ai-prompts"'
  )
);
assert(!/hreflang="(?:zh-Hans|ja|es)"/.test(html));
assert(!/name="robots" content="noindex/.test(html));
for (const name of ['cocoa', 'product', 'chair'])
  assert(html.includes(`/imgs/christmas-prompts/${name}.webp`));
const sitemap = await readFile('.output/public/sitemap.xml', 'utf8');
assert.equal(
  (
    sitemap.match(
      /<loc>https:\/\/seedream55ai.com\/christmas-ai-prompts<\/loc>/g
    ) || []
  ).length,
  1
);
for (const locale of ['zh', 'ja', 'es'])
  assert(!sitemap.includes(`/${locale}/christmas-ai-prompts`));
const result = {
  baselinePages: Object.keys(baseline).length,
  changedMetadata: changes,
  newGallery: true,
};
await writeFile(
  root + '/metadata-verification.json',
  JSON.stringify(result, null, 2)
);
console.log(result);
