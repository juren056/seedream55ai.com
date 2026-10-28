import assert from 'node:assert/strict';

import {
  registerAuthDraftSaver,
  saveAuthDraftBeforeRedirect,
} from '../../src/lib/auth-draft-handoff';

async function main() {
  await saveAuthDraftBeforeRedirect();
  const calls: string[] = [];
  const unregisterOld = registerAuthDraftSaver(async () => {
    calls.push('stale');
  });
  let release!: () => void;
  const unregister = registerAuthDraftSaver(async () => {
    calls.push('saving');
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    calls.push('saved');
  });
  unregisterOld();
  const redirect = saveAuthDraftBeforeRedirect().then(() =>
    calls.push('redirect')
  );
  assert.deepEqual(calls, ['saving']);
  release();
  await redirect;
  assert.deepEqual(calls, ['saving', 'saved', 'redirect']);
  unregister();
  await saveAuthDraftBeforeRedirect();
  assert.equal(calls.length, 3);
  const clean = registerAuthDraftSaver(async () => {
    throw new Error('storage blocked');
  });
  await assert.rejects(saveAuthDraftBeforeRedirect, /storage blocked/);
  clean();
  console.log(
    'Auth draft handoff: awaited persistence, replacement, cleanup and failure passed'
  );
}
void main();
