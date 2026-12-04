import { createFileRoute } from '@tanstack/react-router';

import { AccountStatusNotice } from '@/blocks/account-status';

export const Route = createFileRoute('/settings/account-status')({
  component: () => <AccountStatusNotice detail />,
});
