import { createFileRoute } from '@tanstack/react-router';

import { launchRouteOptions } from '@/lib/seedream-launch-routes';

export const Route = createFileRoute('/prompts/multi-round-editing')(
  launchRouteOptions('/prompts/multi-round-editing')
);
