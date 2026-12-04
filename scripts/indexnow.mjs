import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const origin = 'https://seedream55ai.com';
const keyFile = '2b85e210409147fb8b4b3b44532b74b7.txt';
const stateFile = path.resolve('.artifacts/indexnow/state.json');

export function validUrl(value) {
  const url = new URL(value);
  if (
    url.origin !== origin ||
    url.search ||
    url.hash ||
    url.username ||
    url.password ||
    /\/(?:admin|settings|sign-in|sign-up)(?:\/|$)|\/api\//.test(url.pathname)
  ) {
    throw new Error(`Not a public canonical URL: ${value}`);
  }
  return url.href;
}

/** Ignore JS bundle churn, retaining visible copy, metadata, schema and links/media. */
export function fingerprint(html) {
  const schema = [
    ...html.matchAll(
      /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi
    ),
  ].map((m) => m[1]);
  const clean = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const head = (
    clean.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] || ''
  ).replace(/<link\b[^>]*(?:preload|stylesheet)[^>]*>/gi, '');
  const body = clean.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] || '';
  const text = body
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const links = [...body.matchAll(/\b(?:href|src|poster|alt)="([^"]*)"/gi)].map(
    (m) => m[0]
  );
  return createHash('sha256')
    .update(JSON.stringify([head, schema, text, links]))
    .digest('hex');
}

export async function manifest(directory) {
  const xml = await readFile(path.join(directory, 'sitemap.xml'), 'utf8');
  const entries = {};
  for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = validUrl(match[1].replaceAll('&amp;', '&'));
    const pathname = new URL(url).pathname;
    const file = path.join(
      directory,
      pathname === '/' ? 'index.html' : pathname.slice(1) + '.html'
    );
    const html = await readFile(file, 'utf8');
    if (/<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(html))
      continue;
    if (
      !html.includes(`rel="canonical" href="${url}"`) &&
      !html.includes(`href="${url}" rel="canonical"`)
    ) {
      throw new Error(`Canonical mismatch: ${url}`);
    }
    entries[url] = fingerprint(html);
  }
  if (!Object.keys(entries).length) throw new Error('Empty public sitemap');
  return entries;
}

export function changes(before, after) {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (url) => before[url] !== after[url]
  );
}

export async function submit(urls, request = fetch) {
  if (!urls.length) return [];
  const key = (
    await readFile(new URL('../public/' + keyFile, import.meta.url), 'utf8')
  ).trim();
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key) || keyFile !== key + '.txt')
    throw new Error('Invalid IndexNow key file');
  const keyLocation = `${origin}/${keyFile}`;
  const verification = await request(keyLocation, {
    redirect: 'error',
    signal: AbortSignal.timeout(30_000),
  });
  if (verification.status !== 200 || (await verification.text()).trim() !== key)
    throw new Error('Live IndexNow key verification failed');
  const unique = [...new Set(urls.map(validUrl))];
  const statuses = [];
  for (let i = 0; i < unique.length; i += 10_000) {
    const batch = unique.slice(i, i + 10_000);
    const response = await request('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: new URL(origin).host,
        key,
        keyLocation,
        urlList: batch,
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (![200, 202].includes(response.status))
      throw new Error(
        `IndexNow HTTP ${response.status}; retry later, state was not advanced`
      );
    statuses.push({ status: response.status, count: batch.length });
  }
  return statuses;
}

async function main() {
  const args = process.argv.slice(2);
  const directory = path.resolve(
    process.env.NITRO_OUTPUT_DIR || '.output',
    'public'
  );
  const current = await manifest(directory);
  let previous = null;
  try {
    previous = JSON.parse(await readFile(stateFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const explicit = args.filter((value) => value.startsWith('https://'));
  for (const url of explicit)
    if (!(validUrl(url) in current))
      throw new Error(`URL not in current public sitemap: ${url}`);
  const urls = explicit.length
    ? explicit
    : previous
      ? changes(previous, current)
      : [];
  if (args.includes('--dry-run')) {
    console.log(JSON.stringify({ urls, count: urls.length }));
    return;
  }
  const statuses = args.includes('--baseline') ? [] : await submit(urls);
  await mkdir(path.dirname(stateFile), { recursive: true });
  if (!explicit.length || !previous || args.includes('--baseline')) {
    await writeFile(stateFile + '.tmp', JSON.stringify(current, null, 2));
    await rename(stateFile + '.tmp', stateFile);
  }
  console.log(
    JSON.stringify({
      submitted: args.includes('--baseline') ? 0 : urls.length,
      statuses,
      baselinePages: Object.keys(current).length,
    })
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
