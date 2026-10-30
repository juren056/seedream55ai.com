import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Compare public HTML, never analytics/auth payloads or private account pages.
const [mode, base, file] = process.argv.slice(2);
assert(
  ['capture', 'compare'].includes(mode) && base && file,
  'Usage: node scripts/verify-seo-preservation.mjs capture|compare BASE SNAPSHOT'
);
const digest = (value) => createHash('sha256').update(value).digest('hex');
const approvalIndex = process.argv.indexOf('--approved-additions');
const approvals =
  approvalIndex < 0
    ? {}
    : JSON.parse(await readFile(process.argv[approvalIndex + 1], 'utf8'));
const addedLocaleIndex = process.argv.indexOf('--added-locale');
const addedLocale =
  addedLocaleIndex < 0 ? null : process.argv[addedLocaleIndex + 1];
if (addedLocale)
  assert.equal(
    addedLocale,
    'ja',
    'Only the owner-approved Japanese expansion is supported'
  );
const japanesePaths = JSON.parse(
  await readFile('src/config/locale/japanese-indexable-paths.json', 'utf8')
);
const reviewedAdditions = [];
const replacementIndex = process.argv.indexOf('--approved-text-replacements');
const approvedTextReplacements =
  replacementIndex < 0
    ? {}
    : JSON.parse(await readFile(process.argv[replacementIndex + 1], 'utf8'));
const reviewedReplacements = [];
const attrs = (tag) =>
  Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map((m) => [
      m[1].toLowerCase(),
      m[2],
    ])
  );
async function get(url) {
  const response = await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(30000),
  });
  assert.equal(response.status, 200, `${url}: HTTP ${response.status}`);
  return response.text();
}
const sitemap = await get(`${base}/sitemap.xml`);
let paths = [
  ...new Set(
    [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => new URL(m[1]).pathname
    )
  ),
].sort();
assert(paths.length > 0, 'Empty sitemap');
if (addedLocale) {
  const addedPaths = paths.filter((value) => /^\/ja(?:\/|$)/.test(value));
  assert.deepEqual(
    addedPaths,
    japanesePaths
      .map((value) => (value === '/' ? '/ja' : '/ja' + value))
      .sort(),
    'Unexpected Japanese sitemap expansion'
  );
  paths = paths.filter((value) => !addedPaths.includes(value));
}
const records = {};
let cursor = 0;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (cursor < paths.length) {
      const pathname = paths[cursor++];
      const html = await get(base + pathname);
      const metadata = [...html.matchAll(/<(?:meta|link)\b[^>]*>/gi)].map((m) =>
        attrs(m[0])
      );
      let protectedHtml = html;
      for (const addition of approvals[pathname] || []) {
        assert(
          /^[a-z0-9-]+$/.test(addition.id),
          'Invalid approved addition ID'
        );
        const pattern = new RegExp(
          `<(?<tag>section|button)\\b[^>]*data-content-update="${addition.id}"[^>]*>[\\s\\S]*?<\\/\\k<tag>>`,
          'g'
        );
        const matches = [...protectedHtml.matchAll(pattern)];
        assert.equal(
          matches.length,
          1,
          `${pathname}: approved addition must occur once`
        );
        assert.equal(
          digest(matches[0][0]),
          addition.htmlSha256,
          `${pathname}: reviewed addition changed`
        );
        protectedHtml = protectedHtml.replace(matches[0][0], '');
        reviewedAdditions.push(`${pathname}:${addition.id}`);
      }
      if (addedLocale) {
        // Remove only the newly enabled language choice; original visible content remains protected.
        protectedHtml = protectedHtml.replace(
          /<button\b[^>]*\blang="ja"[^>]*>[\s\S]*?<\/button>/g,
          ''
        );
      }
      let body = (
        protectedHtml.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] || ''
      )
        .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      // Normalize only owner-reviewed visible text changes; all other content
      // must still match the original snapshot after approved additions are removed.
      for (const replacement of approvedTextReplacements[pathname] || []) {
        assert(
          typeof replacement.before === 'string' &&
            replacement.before.length > 0
        );
        assert(
          typeof replacement.after === 'string' && replacement.after.length > 0
        );
        assert.notEqual(replacement.before, replacement.after);
        assert.equal(
          body.split(replacement.after).length,
          2,
          `${pathname}: reviewed replacement must occur once`
        );
        assert(
          !body.includes(replacement.before),
          `${pathname}: old reviewed text remains`
        );
        body = body.replace(replacement.after, replacement.before);
        reviewedReplacements.push(pathname);
      }
      records[pathname] = {
        title: html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1],
        description: metadata.find((a) => a.name === 'description')?.content,
        canonical: metadata.find((a) => a.rel === 'canonical')?.href,
        robots: metadata.find((a) => a.name === 'robots')?.content || '',
        alternates: metadata
          .filter(
            (a) =>
              a.rel === 'alternate' &&
              a.hreflang &&
              !(addedLocale && a.hreflang === addedLocale)
          )
          .map((a) => `${a.hreflang}:${a.href}`)
          .sort(),
        h1: [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
          m[1].replace(/<[^>]*>/g, '').trim()
        ),
        internalLinks: [
          ...new Set(
            [...protectedHtml.matchAll(/<a\b[^>]*>/gi)]
              .map((m) => attrs(m[0]).href)
              .filter(
                (href) =>
                  href?.startsWith('/') ||
                  href?.startsWith('https://seedream55ai.com')
              )
          ),
        ].sort(),
        contentHash: digest(body),
      };
      assert(
        records[pathname].title &&
          records[pathname].description &&
          records[pathname].canonical,
        `${pathname}: missing SEO metadata`
      );
    }
  })
);
let robots = await get(`${base}/robots.txt`);
if (addedLocale)
  robots = robots.replace(
    /^(?:Disallow: \/ja\/(?:admin|settings|api\/)|Allow: \/ja\/api\/\$)\r?\n/gm,
    ''
  );
const result = { paths, robots, records };
if (mode === 'capture') {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(result, null, 2));
} else {
  const before = JSON.parse(await readFile(file, 'utf8'));
  assert.deepEqual(
    result,
    before,
    'Public SEO/content changed; inspect before publishing'
  );
}
console.log(
  `${mode}: ${paths.length} public URLs; metadata, headings, languages, links, readable text and robots verified.`
);
if (reviewedAdditions.length)
  console.log(
    `Only explicitly reviewed additions accepted: ${reviewedAdditions.join(', ')}`
  );
if (reviewedReplacements.length)
  console.log(
    `Only explicitly reviewed text replacements accepted: ${reviewedReplacements.join(', ')}`
  );
