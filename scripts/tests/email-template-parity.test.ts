import assert from 'node:assert/strict';

import {
  businessEmailTemplateKind,
  renderSupportEmailTemplate,
  supportEmailTemplateKinds,
} from '../../src/lib/support-email-templates';
import { m } from '../../src/paraglide/messages.js';

const app = { appName: 'Fixture', appUrl: 'https://fixtures.invalid' };
for (const locale of ['en', 'zh', 'ja', 'es'] as const) {
  for (const kind of supportEmailTemplateKinds) {
    const preview = renderSupportEmailTemplate({ ...app, locale, kind });
    const automatic = renderSupportEmailTemplate({
      ...app,
      locale,
      kind,
      details: 'Verified event facts (UTC)',
      automatic: true,
    });
    assert.equal(automatic.subject, preview.subject);
    assert(
      !/[〔〕{}]/.test(automatic.body),
      'No unresolved placeholders in automatic mail'
    );
    assert(automatic.body.includes('Verified event facts (UTC)'));
    const opts = { locale };
    assert(
      automatic.body.includes(m['support_email.templates.signoff']({}, opts))
    );
    assert(
      preview.body.includes(
        m['support_email.templates.security_note']({}, opts)
      )
    );
    assert(
      automatic.body.endsWith(m['support_email.templates.automatic']({}, opts))
    );
    assert(
      !preview.body.includes(m['support_email.templates.automatic']({}, opts))
    );
    const previewSections = preview.body.split('\n\n');
    const autoSections = automatic.body.split('\n\n');
    assert.equal(autoSections[0], previewSections[0], 'Same greeting');
    assert.equal(autoSections[1], previewSections[1], 'Same introduction');
    const expectedPrefix = `https://fixtures.invalid${locale === 'en' ? '' : '/' + locale}/`;
    assert(automatic.body.includes(expectedPrefix));
    if (kind === 'restored' || kind === 'restricted')
      assert(automatic.body.includes(expectedPrefix + 'account-status'));
  }
}
assert.equal(
  businessEmailTemplateKind('generation_status', { status: 'restricted' }),
  'restricted'
);
assert.equal(
  businessEmailTemplateKind('account_status', { status: 'banned' }),
  'restricted'
);
assert.equal(
  businessEmailTemplateKind('generation_status', { status: 'active' }),
  'restored'
);
assert.equal(
  businessEmailTemplateKind('account_status', { status: 'active' }),
  'restored'
);
assert.equal(businessEmailTemplateKind('payment_received', {}), 'purchase');
assert.equal(
  businessEmailTemplateKind('subscription_changed', {}),
  'subscription'
);
assert.equal(businessEmailTemplateKind('ticket_reply', {}), 'reply');
assert.equal(businessEmailTemplateKind('credits_refunded', {}), 'refund');
assert.equal(businessEmailTemplateKind('feedback_review', {}), 'feedback');
assert.equal(businessEmailTemplateKind('task_succeeded', {}), undefined);
for (const actionPath of [
  '//evil.test',
  'https://evil.test',
  '/\\evil.test',
  '/\nheader',
]) {
  assert.throws(() =>
    renderSupportEmailTemplate({
      ...app,
      locale: 'en',
      kind: 'reply',
      actionPath,
    })
  );
}
const named = renderSupportEmailTemplate({
  ...app,
  locale: 'en',
  kind: 'reply',
  details: 'Verified',
  name: 'Name\r\nInjected',
});
assert.match(named.body.split('\n')[0], /^Hello Name +Injected$/);
console.log(
  'PASS: all seven shared templates in four languages, parity, safe local links, no automatic placeholders, account/generation mapping.'
);
