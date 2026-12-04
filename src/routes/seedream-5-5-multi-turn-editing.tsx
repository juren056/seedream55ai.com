import { createFileRoute } from '@tanstack/react-router';

import { launchRouteOptions } from '@/lib/seedream-launch-routes';

export const Route = createFileRoute('/seedream-5-5-multi-turn-editing')(
  launchRouteOptions('/seedream-5-5-multi-turn-editing')
);
