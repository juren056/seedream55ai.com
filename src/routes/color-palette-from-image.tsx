import { createFileRoute } from '@tanstack/react-router';

import { freeToolRouteOptions } from '@/blocks/free-tools-page';

export const Route = createFileRoute('/color-palette-from-image')(
  freeToolRouteOptions('color-palette-from-image')
);
