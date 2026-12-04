import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root =
  process.env.NITRO_OUTPUT_DIR || '.artifacts/purchase-activity-final-output';
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]
  );
}
const serverFiles = files(path.join(root, 'server')).filter((p) =>
  p.endsWith('.mjs')
);
const server = serverFiles
  .map((p) => readFileSync(p, 'utf8'))
  .find((s) => s.includes('function maskBuyerName(name)'));
assert.ok(server, 'Purchase feed is bundled');
const match = server.match(/function maskBuyerName\(name\) \{[\s\S]*?\n\}/);
assert.ok(match, 'Compiled masking function exists');
const mask = new Function(`return (${match[0]})`)();
assert.equal(mask('Ethan Smith'), 'Et**');
assert.equal(mask('\u5f20\u4e09'), '\u5f20**');
assert.equal(mask('A'), 'User **');
assert.equal(mask('person@example.test'), 'User **');
assert.ok(server.includes('/api/purchase-activity'));
const assets = files(path.join(root, 'public', 'assets'));
const css = assets
  .filter((p) => p.endsWith('.css'))
  .map((p) => readFileSync(p, 'utf8'))
  .join('');
for (const token of ['purchase-receipt', '#ffc39c', '#ffd166', '#e8c68a'])
  assert.ok(css.includes(token), token);
const js = assets
  .filter((p) => p.endsWith('.js'))
  .map((p) => readFileSync(p, 'utf8'))
  .find((s) => s.includes('purchase-receipt-icon'));
assert.ok(js?.includes('M3 1h18a2 2'), 'Filled receipt check icon is bundled');
const config = JSON.parse(
  readFileSync(path.join(root, 'server', 'wrangler.json'), 'utf8')
);
assert.equal(config.name, 'seedream55ai-com');
console.log(
  'PASS final Cloudflare artifact: short-name masking, feed route, exact color tokens, filled receipt and Worker identity'
);
