import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import {
  getEditWorkspace,
  saveEditWorkspace,
} from '@/modules/creative-projects/service';
import { assertSameOriginWrite } from '@/lib/request-origin';
import { respData, respErr } from '@/lib/resp';

async function GET({ request }: { request: Request }) {
  const user = (await getAuth().api.getSession({ headers: request.headers }))
    ?.user;
  if (!user) return respErr('Unauthorized', { status: 401 });
  return respData(await getEditWorkspace(user.id));
}
async function POST({ request }: { request: Request }) {
  try {
    assertSameOriginWrite(request);
    const user = (await getAuth().api.getSession({ headers: request.headers }))
      ?.user;
    if (!user) return respErr('Unauthorized', { status: 401 });
    const body = await request.json();
    if (body.userId !== user.id)
      return respErr('Account changed', { status: 403 });
    return respData(
      await saveEditWorkspace(user.id, body.state, body.revision)
    );
  } catch (error) {
    return respErr(
      error instanceof Error ? error.message : 'Unable to save edit workspace',
      { status: 409 }
    );
  }
}
export const Route = createFileRoute('/api/studio/edit-workspace')({
  server: { handlers: { GET, POST } },
});
