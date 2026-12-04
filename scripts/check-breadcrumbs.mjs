import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const directory = path.resolve(
  process.argv[2] ||
    (process.env.NITRO_OUTPUT_DIR &&
      `${process.env.NITRO_OUTPUT_DIR}/public`) ||
    '.output/public'
);
const paths = JSON.parse(
  readFileSync('src/config/public-prerender-paths.json', 'utf8')
);
const policy = JSON.parse(
  readFileSync('src/config/breadcrumb-policy.json', 'utf8')
);
const hidden = (route) => {
  const normalized =
    route.replace(/^\/(?:zh|ja|es)(?=\/|$)/, '').replace(/\/+$/, '') || '/';
  return (
    policy.hiddenExact.includes(normalized) ||
    policy.hiddenPrefixes.some(
      (prefix) => normalized === prefix || normalized.startsWith(prefix + '/')
    )
  );
};
const labels = {
  en: 'Breadcrumb',
  zh: '面包屑导航',
  ja: 'パンくずリスト',
  es: 'Ruta de navegación',
};
const decode = (text) =>
  text.replace(
    /&(?:#(x[0-9a-f]+|\d+)|amp|quot|lt|gt|apos);/gi,
    (match, number) =>
      number
        ? String.fromCodePoint(
            number[0].toLowerCase() === 'x'
              ? parseInt(number.slice(1), 16)
              : Number(number)
          )
        : {
            '&amp;': '&',
            '&quot;': '"',
            '&lt;': '<',
            '&gt;': '>',
            '&apos;': "'",
          }[match] || match
  );
const plain = (html) =>
  decode(html.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
let checked = 0;
let excluded = 0;
for (const route of paths) {
  const html = readFileSync(
    path.join(
      directory,
      route === '/' ? 'index.html' : `${route.slice(1)}.html`
    ),
    'utf8'
  );
  const navs = [
    ...html.matchAll(/<nav\b[^>]*data-site-breadcrumb[^>]*>([\s\S]*?)<\/nav>/g),
  ];
  const scripts = [
    ...html.matchAll(
      /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
    ),
  ]
    .flatMap((match) => {
      const data = JSON.parse(match[1]);
      return data['@graph'] || [data];
    })
    .filter((item) => item['@type'] === 'BreadcrumbList');
  const omit = hidden(route);
  assert.equal(navs.length, omit ? 0 : 1, `${route}: visible breadcrumb count`);
  assert.equal(scripts.length, omit ? 0 : 1, `${route}: schema count`);
  if (omit) {
    excluded++;
    continue;
  }
  const nav = navs[0];
  const locale = route.match(/^\/(zh|ja|es)(?:\/|$)/)?.[1] || 'en';
  assert(
    nav[0].includes(`aria-label="${labels[locale]}"`),
    `${route}: localized landmark`
  );
  const items = [...nav[1].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(
    (match) => match[1]
  );
  assert(items.length >= 2, `${route}: complete hierarchy`);
  assert.equal(
    (nav[1].match(/aria-current="page"/g) || []).length,
    1,
    `${route}: current marker`
  );
  const trail = scripts[0]?.itemListElement;
  if (trail)
    assert.equal(trail.length, items.length, `${route}: schema length`);
  items.forEach((item, index) => {
    const name = plain(item);
    assert(
      name && !/navigation\.breadcrumb\.|undefined/.test(name),
      `${route}: missing label`
    );
    const last = index === items.length - 1;
    const href = item.match(/<a\b[^>]*href="([^"]+)"/)?.[1];
    let target = route;
    if (last) {
      assert(
        !href && item.includes('aria-current="page"'),
        `${route}: last item semantics`
      );
    } else {
      assert(href, `${route}: ancestor link`);
      const url = new URL(decode(href), 'https://seedream55ai.com');
      target = url.pathname.replace(/\/$/, '') || '/';
      assert.equal(
        url.origin,
        'https://seedream55ai.com',
        `${route}: link origin`
      );
      assert(paths.includes(target), `${route}: missing ancestor ${target}`);
      assert.equal(
        target.match(/^\/(zh|ja|es)(?:\/|$)/)?.[1] || 'en',
        locale,
        `${route}: link locale`
      );
    }
    if (trail) {
      assert.equal(trail[index].name, name, `${route}: schema label`);
      assert.equal(trail[index].position, index + 1);
      assert.equal(
        new URL(trail[index].item).pathname.replace(/\/$/, '') || '/',
        target,
        `${route}: schema link`
      );
    }
  });
  checked++;
}
console.log(
  `Breadcrumb policy passed: ${checked} content pages retain hierarchy; ${excluded} homepage/transaction/flat pages have no breadcrumb or breadcrumb schema. All four locales, links and current markers agree.`
);
