import { createFileRoute } from '@tanstack/react-router';

import { modelLaunchRouteOptions } from '@/lib/model-launch-routes';

export const Route = createFileRoute('/gpt-image-2-6')(
  modelLaunchRouteOptions('gpt-image-2-6')
);
