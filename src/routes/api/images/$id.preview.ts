import { createFileRoute } from '@tanstack/react-router';

import { imageFileResponse } from '@/lib/image-file-response.server';

async function GET(args: { request: Request; params: { id: string } }) {
  return imageFileResponse(args, true);
}
export const Route = createFileRoute('/api/images/$id/preview')({
  server: { handlers: { GET } },
});
