import { createFileRoute } from '@tanstack/react-router';

import { freeToolRouteOptions } from '@/blocks/free-tools-page';

export const Route = createFileRoute('/compress-image-to-100kb')(
  freeToolRouteOptions('compress-image-to-100kb')
);
