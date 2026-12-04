import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toast as rawToast } from 'sonner';

import { generationFailureCategory } from '../../src/lib/generation-errors';
import {
  localizedStatus,
  localizeNotice,
} from '../../src/lib/localized-notice';
import { toast } from '../../src/lib/toast';
import {
  overwriteGetLocale,
  type Locale,
} from '../../src/paraglide/runtime.js';

const aliases = JSON.parse(
  readFileSync('src/lib/notice-source-map.json', 'utf8')
);
const until = '2026-11-22T13:30:58.914Z';
const restriction = `Generation is temporarily restricted until ${until}. Review the content policy or contact support if you believe this is a mistake.`;
let current: Locale = 'en';
overwriteGetLocale(() => current);
for (const locale of ['en', 'zh', 'ja', 'es'] as const) {
  current = locale;
  for (const source of Object.keys(aliases)) {
    const translated = localizeNotice(source, locale, 'error');
    assert(
      translated && !translated.startsWith('notice.'),
      `${locale}: ${source}`
    );
    if (locale !== 'en')
      assert.notEqual(translated, source, `${locale}: untranslated ${source}`);
  }
  const displayed = localizeNotice(restriction);
  if (locale !== 'en') {
    assert.notEqual(
      localizeNotice('Too many requests', locale, 'error'),
      'Too many requests'
    );
    assert.notEqual(
      localizeNotice('Token expired', locale, 'error'),
      'Token expired'
    );
  }
  assert(
    localizeNotice(
      'Seedream 5.5 accepts at most 10 reference images',
      locale
    ).includes('10')
  );
  assert.notEqual(
    localizeNotice('Download failed', locale),
    localizeNotice('The completed task did not return an image.', locale)
  );
  assert.equal(
    localizeNotice(displayed, locale, 'error'),
    displayed,
    'Display translation must be idempotent'
  );
  assert(
    !displayed.includes(until),
    'Do not show an unformatted ISO timestamp'
  );
  assert(displayed.includes('2026'));
  const id = toast.error(restriction, {
    id: `notice-${locale}`,
    duration: 9123,
  });
  const notice = rawToast.getHistory().find((n) => n.id === id);
  assert(notice && 'title' in notice);
  assert.equal(notice.title, displayed);
  assert.equal(notice.duration, 9123, 'Toast timing must remain unchanged');
  toast.success('Project saved.', { id: `saved-${locale}` });
  const saved = rawToast.getHistory().find((n) => n.id === `saved-${locale}`);
  assert(saved && 'title' in saved);
  assert.equal(saved.title, localizeNotice('Project saved.', locale));
  assert(
    !localizeNotice('feedback_quality_short', locale).includes(
      'feedback_quality_'
    )
  );
  assert(
    !localizeNotice(
      'Output count must be an integer between 1 and 4',
      locale
    ).includes('notice.')
  );
  assert(
    localizeNotice('Prompt must contain 1–12000 characters', locale).includes(
      '12000'
    )
  );
  assert.equal(localizeNotice('用户自己写的反馈', locale), '用户自己写的反馈');
  assert.equal(
    localizeNotice('Gracias por la ayuda.', locale),
    'Gracias por la ayuda.'
  );
  assert.notEqual(localizedStatus('failed', locale), 'failed');
  assert(
    !localizeNotice(
      'Unexpected upstream token=secret',
      locale,
      'error'
    ).includes('secret')
  );
  const raw = new Error(
    'This request was blocked by the content safety policy.'
  );
  const before = raw.message;
  localizeNotice(raw, locale, 'error');
  assert.equal(raw.message, before, 'Never mutate raw API/provider errors');
  assert.equal(generationFailureCategory(raw.message), 'safety_block');
}
current = 'zh';
assert.match(localizeNotice(restriction), /生成功能暂时受限/);
assert.match(
  localizeNotice(
    'Generation is temporarily restricted. Review the content policy or contact support if you believe this is a mistake.'
  ),
  /生成功能暂时受限/
);
assert.match(
  localizeNotice(
    `Generation is temporarily restricted until ${until} after repeated content policy violations. No credits were charged.`
  ),
  /本次请求未扣积分/
);
console.log(
  'PASS: four locales, all source aliases, live locale switching, restriction times, toast durations, success/error notices and raw-error preservation'
);
