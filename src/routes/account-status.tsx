import { createFileRoute } from '@tanstack/react-router';

import { m } from '@/paraglide/messages.js';
import { AccountStatusNotice } from '@/blocks/account-status';
import { LocaleSelector } from '@/components/locale-selector';

export const Route = createFileRoute('/account-status')({
  loader: () => ({ title: m['account_status.title']() }),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.title },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: () => (
    <main className="account-status-standalone">
      <LocaleSelector />
      <AccountStatusNotice detail />
    </main>
  ),
});
