import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

import settings from '../project.inlang/settings.json';
import archived from '../src/config/locale/archived-locales.json';
import japanese from '../src/config/locale/japanese-indexable-paths.json';
import { unpublishedLocaleTarget } from '../src/config/locale/publication';
import spanish from '../src/config/locale/spanish-indexable-paths.json';
import paths from '../src/config/public-prerender-paths.json';
import { launchRoutes } from '../src/config/seedream-launch';
import { publishedIndexableLocales } from '../src/lib/seo';

assert.deepEqual(settings.locales, ['en', 'zh', 'ja', 'es']);
assert.equal(new Set(paths).size, paths.length);
const base = paths.filter((p) => !/^\/(zh|ja|es)(\/|$)/.test(p));
for (const locale of settings.locales) {
  const expected = base
    .map((p) => (locale === 'en' ? p : `/${locale}${p === '/' ? '' : p}`))
    .sort();
  const actual = paths
    .filter((p) =>
      locale === 'en'
        ? !/^\/(zh|ja|es)(\/|$)/.test(p)
        : p === `/${locale}` || p.startsWith(`/${locale}/`)
    )
    .sort();
  assert.deepEqual(actual, expected, `Missing public pages for ${locale}`);
  for (const p of expected)
    assert.equal(
      unpublishedLocaleTarget(p),
      null,
      `Unexpected fallback for ${p}`
    );
  const messages = JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8'));
  const english = JSON.parse(readFileSync('messages/en.json', 'utf8'));
  assert.deepEqual(Object.keys(messages).sort(), Object.keys(english).sort());
  for (const [key, value] of Object.entries(english)) {
    const placeholders = (s: string) =>
      [...s.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1]).sort();
    assert.deepEqual(
      placeholders(messages[key]),
      placeholders(value as string),
      `${locale}/${key} interpolation`
    );
  }
  for (const folder of ['pages', 'posts']) {
    const slugs = readdirSync(`src/content/${folder}`)
      .filter((n) => n.endsWith('.en.mdx'))
      .map((n) => n.replace('.en.mdx', ''));
    for (const slug of slugs)
      assert(
        existsSync(`src/content/${folder}/${slug}.${locale}.mdx`),
        `${folder}/${slug}.${locale}`
      );
  }
}
assert.deepEqual(japanese, spanish);
for (const p of base.filter((p) => p !== '/checkout'))
  assert.deepEqual(publishedIndexableLocales(p), settings.locales, p);
for (const route of launchRoutes)
  assert.deepEqual(route.locales, settings.locales, route.path);
assert.equal(archived.length, 14);
for (const locale of archived) {
  assert(existsSync(`messages/${locale}.json`));
  const prefix = locale.toLowerCase(),
    target = prefix === 'zh-tw' ? '/zh' : '';
  assert.equal(
    unpublishedLocaleTarget(`/${prefix}/pricing`),
    `${target}/pricing`
  );
}
assert(!unpublishedLocaleTarget('/ru//evil.example')!.startsWith('//'));
console.log(
  `PASS: ${base.length} pages × four locales; metadata publication, MDX, messages and interpolation parity; archived languages preserved.`
);
