import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { readLaunchTask } from '@/modules/images/model-launch';
import { respData, respErr } from '@/lib/resp';

async function GET({
  request,
  params,
}: {
  request: Request;
  params: { id: string };
}) {
  try {
    const user = (await getAuth().api.getSession({ headers: request.headers }))
      ?.user;
    if (!user) return respErr('Unauthorized', { status: 401 });
    return respData(await readLaunchTask(params.id, user.id));
  } catch (error) {
    return respErr(error instanceof Error ? error.message : 'Task unavailable');
  }
}
export const Route = createFileRoute('/api/model-launch/$id')({
  server: { handlers: { GET } },
});
