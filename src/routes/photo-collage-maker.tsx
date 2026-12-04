import { createFileRoute } from '@tanstack/react-router';

import { freeToolRouteOptions } from '@/blocks/free-tools-page';

export const Route = createFileRoute('/photo-collage-maker')(
  freeToolRouteOptions('photo-collage-maker')
);
