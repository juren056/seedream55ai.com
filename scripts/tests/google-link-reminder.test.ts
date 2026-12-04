import assert from 'node:assert/strict';

import {
  clearGoogleLinkLogin,
  googleLinkReminderPending,
  hasGoogleLinkLogin,
  rememberGoogleLinkLogin,
} from '../../src/lib/google-link-reminder';

for (const [providers, enabled, result] of [
  [['credential'], true, false],
  [['credential', 'google'], true, false],
  [['google'], true, false],
  [[], true, false],
  [['credential'], false, false],
] as const)
  assert.equal(googleLinkReminderPending(providers, enabled), result);
const values = new Map<string, string>();
Object.assign(globalThis, {
  window: new EventTarget(),
  sessionStorage: {
    setItem: (k: string, v: string) => values.set(k, v),
    getItem: (k: string) => values.get(k) || null,
    removeItem: (k: string) => values.delete(k),
  },
});
rememberGoogleLinkLogin('one');
assert.equal(hasGoogleLinkLogin('one'), false);
assert.equal(hasGoogleLinkLogin('two'), false);
clearGoogleLinkLogin('two');
assert.equal(hasGoogleLinkLogin('one'), false);
clearGoogleLinkLogin('one');
assert.equal(hasGoogleLinkLogin('one'), false);
values.set('seedream-google-link-login-v1', 'broken');
assert.equal(hasGoogleLinkLogin('one'), false);
values.set(
  'seedream-google-link-login-v1',
  JSON.stringify({ userId: 'one', at: Date.now() - 16 * 60 * 1000 })
);
assert.equal(hasGoogleLinkLogin('one'), false);
assert.equal(values.has('seedream-google-link-login-v1'), true);
console.log(
  'PASS: retired promotion stays disabled and no new login hint is created; malformed/expired hints remain safe'
);
