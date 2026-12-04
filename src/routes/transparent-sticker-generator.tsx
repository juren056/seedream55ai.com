import { createFileRoute } from '@tanstack/react-router';

import { launchRouteOptions } from '@/lib/seedream-launch-routes';

export const Route = createFileRoute('/transparent-sticker-generator')(
  launchRouteOptions('/transparent-sticker-generator')
);
