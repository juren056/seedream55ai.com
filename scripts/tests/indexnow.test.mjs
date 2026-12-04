import assert from 'node:assert/strict';

import { changes, fingerprint, submit, validUrl } from '../indexnow.mjs';

assert.equal(
  validUrl('https://seedream55ai.com/api'),
  'https://seedream55ai.com/api'
);
assert.throws(() =>
  validUrl('https://seedream55ai.com/api/user/login-methods')
);

const html = (text, bundle = 'one.js') =>
  `<html><head><title>Test</title><link rel="modulepreload" href="/${bundle}"></head><body><h1>${text}</h1><script src="/${bundle}">runtime</script></body></html>`;
assert.equal(fingerprint(html('Same')), fingerprint(html('Same', 'two.js')));
assert.notEqual(fingerprint(html('Same')), fingerprint(html('Changed')));
assert.deepEqual(changes({ a: '1', b: '2' }, { a: '3', c: '4' }), [
  'a',
  'b',
  'c',
]);
for (const url of [
  'https://other.test/',
  'https://seedream55ai.com/admin',
  'https://seedream55ai.com/zh/settings/credits',
  'https://seedream55ai.com/?secret=1',
])
  assert.throws(() => validUrl(url));
let posts = 0;
const request = async (url, options) => {
  if (!options.method) return new Response('2b85e210409147fb8b4b3b44532b74b7');
  posts++;
  const body = JSON.parse(options.body);
  assert.equal(body.host, 'seedream55ai.com');
  assert.equal(body.urlList.length, 1);
  assert.equal(
    body.keyLocation,
    'https://seedream55ai.com/2b85e210409147fb8b4b3b44532b74b7.txt'
  );
  return new Response(null, { status: 202 });
};
assert.deepEqual(
  await submit(
    ['https://seedream55ai.com/', 'https://seedream55ai.com/'],
    request
  ),
  [{ status: 202, count: 1 }]
);
assert.equal(posts, 1);
await assert.rejects(
  submit(['https://seedream55ai.com/'], async () => new Response('wrong')),
  /verification failed/
);
await assert.rejects(
  submit(['https://seedream55ai.com/'], async (url, options) =>
    options.method
      ? new Response(null, { status: 429 })
      : new Response('2b85e210409147fb8b4b3b44532b74b7')
  ),
  /HTTP 429/
);
console.log(
  'PASS: semantic changes, private/foreign URLs, duplicate suppression, verification, 202 handling and retryable 429.'
);
