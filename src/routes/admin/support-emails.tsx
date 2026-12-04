import { createFileRoute } from '@tanstack/react-router';

import { AdminSupportEmails } from '@/blocks/admin-support-emails';

export const Route = createFileRoute('/admin/support-emails')({
  head: () => ({ meta: [{ name: 'robots', content: 'noindex, nofollow' }] }),
  component: AdminSupportEmails,
});
