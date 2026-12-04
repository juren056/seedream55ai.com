import { createFileRoute } from '@tanstack/react-router';

import { UserConversionTimeline } from '@/blocks/admin-conversion';

export const Route = createFileRoute('/admin/user-timeline/$userId')({
  component: Page,
});
function Page() {
  const { userId } = Route.useParams();
  return <UserConversionTimeline userId={userId} />;
}
