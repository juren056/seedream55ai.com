import assert from 'node:assert/strict';

import { consumeAuthIntent } from '../../src/lib/auth-analytics';

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => {
    values.set(key, value);
  },
  removeItem: (key: string) => {
    values.delete(key);
  },
};
const put = (value: unknown) =>
  storage.setItem('seedream:auth-intent:v1', JSON.stringify(value));
put({ method: 'email', confirmedSignup: true, at: 100 });
assert.deepEqual(consumeAuthIntent(storage, 200), {
  method: 'email',
  confirmedSignup: true,
});
assert.equal(
  consumeAuthIntent(storage, 200),
  null,
  'Remount cannot double count'
);
put({ method: 'google', confirmedSignup: false, at: 100 });
assert.deepEqual(consumeAuthIntent(storage, 200), {
  method: 'google',
  confirmedSignup: false,
});
put({ method: 'google', at: 100 });
assert.equal(
  consumeAuthIntent(storage, 100 + 86400001),
  null,
  'Expired intent is not a conversion'
);
storage.setItem('image-studio:signup-pending', '1');
assert.deepEqual(
  consumeAuthIntent(storage),
  { method: 'unknown', confirmedSignup: false },
  'Legacy intent is not evidence of a new account'
);
put({ method: 'private@example.test', confirmedSignup: true, at: 100 });
assert.equal(
  consumeAuthIntent(storage, 200),
  null,
  'Arbitrary stored values cannot become analytics identifiers'
);
storage.setItem('seedream:auth-intent:v1', '{broken');
assert.equal(consumeAuthIntent(storage), null);
console.log(
  'Auth completion deduplication, OAuth semantics, expiration and privacy passed.'
);
