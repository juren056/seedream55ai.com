import { createFileRoute } from '@tanstack/react-router';

import { AdminConversion } from '@/blocks/admin-conversion';

export const Route = createFileRoute('/admin/conversion')({
  component: AdminConversion,
});
