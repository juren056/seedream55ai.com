import { createFileRoute } from '@tanstack/react-router';

import { modelLaunchRouteOptions } from '@/lib/model-launch-routes';

export const Route = createFileRoute('/nano-banana-3')(
  modelLaunchRouteOptions('nano-banana-3')
);
