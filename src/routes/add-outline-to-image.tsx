import { createFileRoute } from '@tanstack/react-router';

import { freeToolRouteOptions } from '@/blocks/free-tools-page';

export const Route = createFileRoute('/add-outline-to-image')(
  freeToolRouteOptions('add-outline-to-image')
);
