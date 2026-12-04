import { createFileRoute } from '@tanstack/react-router';

import { launchRouteOptions } from '@/lib/seedream-launch-routes';

export const Route = createFileRoute('/prompts/small-text')(
  launchRouteOptions('/prompts/small-text')
);
