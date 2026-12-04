import { createFileRoute } from '@tanstack/react-router';

import { launchRouteOptions } from '@/lib/seedream-launch-routes';

export const Route = createFileRoute('/blog/seedream-5-5-vs-seedream-5-0-pro')(
  launchRouteOptions('/blog/seedream-5-5-vs-seedream-5-0-pro')
);
