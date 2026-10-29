import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import cases from '../../src/config/text-editing-cases.json';

// Production reference policy accepts HTTPS inputs; standalone tests have no env file loader.
process.env.VITE_APP_URL = 'https://seedream55ai.com';
const { publicRecipeDraft, resolveGeneratorEntry } =
  await import('../../src/lib/generator-entry');

const evidence = JSON.parse(
  readFileSync('public/evidence/text-editing-20261029.json', 'utf8')
);
assert.equal(cases.length, 4);
for (const item of cases) {
  const id = `text-edit-${item.id}`;
  const draft = publicRecipeDraft(id);
  assert(draft);
  assert.equal(draft.model, 'seedream-5-pro');
  assert.equal(draft.operation, 'edit');
  assert.equal(draft.outputCount, 1);
  assert.equal(draft.prompt, item.prompt);
  assert.equal(draft.imageUrls.length, 1);
  assert.equal(
    new URL(draft.imageUrls[0]).pathname,
    item.input.replace('.webp', '.png')
  );
  assert(!draft.imageUrls[0].includes('-output.'));
  const recorded = evidence.records.find(
    (record: { id: string }) => record.id === item.id
  );
  assert(recorded);
  for (const kind of ['input', 'output'] as const) {
    const bytes = readFileSync(`public${recorded[kind]}`);
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      recorded[`${kind}Sha256`]
    );
  }
  const stale = {
    ...draft,
    prompt: 'my saved draft',
    imageUrls: ['https://example.test/old.png'],
  };
  const entry = resolveGeneratorEntry(
    new URLSearchParams({ recipe: id }),
    stale,
    null,
    'seedream-5.5'
  );
  assert.equal(entry.explicit, true);
  assert.deepEqual(entry.draft, draft);
  assert.equal(stale.prompt, 'my saved draft');
}
const own = resolveGeneratorEntry(
  new URLSearchParams({
    mode: 'edit',
    model: 'seedream-5-pro',
    prompt: cases[0].prompt,
  }),
  { imageUrls: ['https://example.test/stale.png'] },
  null,
  'seedream-5.5'
);
assert.equal(own.draft?.operation, 'edit');
assert.deepEqual(own.draft?.imageUrls, []);
assert.equal(
  publicRecipeDraft('text-edit-https://example.test/unsafe.png'),
  null
);
console.log(
  'Four source-only reference recipes, explicit draft isolation, own-upload reset and original output hashes passed. No generation submitted.'
);
