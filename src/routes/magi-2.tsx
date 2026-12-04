import { createFileRoute } from '@tanstack/react-router';

import { modelLaunchRouteOptions } from '@/lib/model-launch-routes';

export const Route = createFileRoute('/magi-2')(
  modelLaunchRouteOptions('magi-2')
);
