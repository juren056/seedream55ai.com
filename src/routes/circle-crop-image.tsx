import { createFileRoute } from '@tanstack/react-router';

import { freeToolRouteOptions } from '@/blocks/free-tools-page';

export const Route = createFileRoute('/circle-crop-image')(
  freeToolRouteOptions('circle-crop-image')
);
