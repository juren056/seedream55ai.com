import { createFileRoute } from '@tanstack/react-router';

import { launchRouteOptions } from '@/lib/seedream-launch-routes';

export const Route = createFileRoute('/ai-ecommerce-main-image')(
  launchRouteOptions('/ai-ecommerce-main-image')
);
