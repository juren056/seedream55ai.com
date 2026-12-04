import assert from 'node:assert/strict';

const storage = new Map<string, string>();
Object.assign(globalThis, {
  window: {},
  location: new URL(
    'https://seedream55ai.com/pricing?utm_source=x&utm_medium=social&token=secret'
  ),
  document: { referrer: 'https://google.com/search?q=secret' },
  sessionStorage: {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  },
});
const sent: any[] = [];
globalThis.fetch = async (_url, init) => {
  sent.push(JSON.parse(String(init?.body)));
  return Response.json({ code: 0, message: 'ok', data: { captured: true } });
};
const { captureAcquisition, acquisitionIdentityBoundary } =
  await import('../../src/lib/acquisition-client');
await captureAcquisition();
assert.deepEqual(sent[0], {
  path: '/pricing',
  utm: { source: 'x', medium: 'social' },
  referrer: 'https://google.com',
});
assert.ok(!JSON.stringify(sent).includes('secret'));
acquisitionIdentityBoundary();
await captureAcquisition();
assert.deepEqual(sent[1], { path: '/pricing', utm: {}, referrer: '' });
acquisitionIdentityBoundary();
await captureAcquisition();
assert.deepEqual(
  sent[2],
  sent[1],
  'Repeated boundaries must not restore stale UTM'
);
Object.assign(globalThis, {
  location: new URL('https://seedream55ai.com/reset-password?token=secret'),
});
await captureAcquisition();
assert.equal(sent.length, 3);
Object.assign(globalThis, {
  location: new URL('https://seedream55ai.com/sign-up'),
});
globalThis.fetch = async (_url, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener(
      'abort',
      () => reject(new Error('Blocked')),
      { once: true }
    );
  });
const start = Date.now();
const keepAlive = setInterval(() => {}, 1000);
const requests = [captureAcquisition()];
for (let i = 0; i < 5; i++) {
  Object.assign(globalThis, {
    location: new URL(`https://seedream55ai.com/sign-up?utm_campaign=${i}`),
  });
  requests.push(captureAcquisition());
}
await Promise.all(requests);
clearInterval(keepAlive);
assert.ok(
  Date.now() - start < 3500,
  'Rapid navigation cannot multiply auth delay'
);
console.log(
  'PASS: client query minimization, repeated account boundary, private paths, failure recovery and bounded auth delay.'
);
