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
const reviewedAdditions = [];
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
const paths = [
  ...new Set(
    [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => new URL(m[1]).pathname
    )
  ),
].sort();
assert(paths.length > 0, 'Empty sitemap');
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
      const body = (
        protectedHtml.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] || ''
      )
        .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      records[pathname] = {
        title: html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1],
        description: metadata.find((a) => a.name === 'description')?.content,
        canonical: metadata.find((a) => a.rel === 'canonical')?.href,
        robots: metadata.find((a) => a.name === 'robots')?.content || '',
        alternates: metadata
          .filter((a) => a.rel === 'alternate' && a.hreflang)
          .map((a) => `${a.hreflang}:${a.href}`)
          .sort(),
        h1: [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
          m[1].replace(/<[^>]*>/g, '').trim()
        ),
        internalLinks: [
          ...new Set(
            [...html.matchAll(/<a\b[^>]*>/gi)]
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
const result = { paths, robots: await get(`${base}/robots.txt`), records };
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
