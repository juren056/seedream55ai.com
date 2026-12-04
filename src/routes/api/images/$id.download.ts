import { createFileRoute } from '@tanstack/react-router';

import { imageFileResponse } from '@/lib/image-file-response.server';

export const Route = createFileRoute('/api/images/$id/download')({
  server: { handlers: { GET: imageFileResponse } },
});
