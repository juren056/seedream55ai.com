import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { getAuth } from '@/core/auth';
import { getAllConfigs } from '@/modules/config/service';
import { hasPermission } from '@/modules/rbac/service';
import {
  getSupportEmail,
  listSupportEmails,
  sendSupportEmail,
  SupportEmailError,
  supportMailConfig,
} from '@/modules/support-email/service';
import { respData, respErr } from '@/lib/resp';

const headers = { 'Cache-Control': 'private, no-store' };
async function actor(request: Request) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user) throw new SupportEmailError('Unauthorized', 401);
  if (
    !(await hasPermission(session.user.id, 'admin.access')) ||
    !(await hasPermission(session.user.id, 'admin.settings.write'))
  )
    throw new SupportEmailError('Forbidden', 403);
  return session.user;
}
function failure(error: unknown) {
  const status =
    error instanceof SupportEmailError
      ? error.status
      : error instanceof z.ZodError || error instanceof SyntaxError
        ? 400
        : 500;
  return respErr(
    error instanceof SupportEmailError
      ? error.message
      : status === 400
        ? 'support_email.invalid'
        : 'support_email.unavailable',
    { status, headers }
  );
}
async function GET({ request }: { request: Request }) {
  try {
    await actor(request);
    const params = new URL(request.url).searchParams;
    if (params.has('id'))
      return respData(
        await getSupportEmail(
          z
            .string()
            .regex(/^(?:[0-9a-f-]{36}|sys_[0-9a-f]{64})$/)
            .parse(params.get('id'))
        ),
        { headers }
      );
    const page = z.coerce
      .number()
      .int()
      .min(1)
      .max(10000)
      .parse(params.get('page') || 1);
    return respData(
      {
        ...(await listSupportEmails(page)),
        ...supportMailConfig(await getAllConfigs()),
      },
      { headers }
    );
  } catch (error) {
    return failure(error);
  }
}
async function POST({ request }: { request: Request }) {
  try {
    if (request.headers.get('origin') !== new URL(request.url).origin)
      throw new SupportEmailError('Forbidden', 403);
    const user = await actor(request);
    const text = await request.text();
    if (text.length > 100000)
      throw new SupportEmailError('support_email.invalid', 413);
    return respData(
      await sendSupportEmail(user, JSON.parse(text), await getAllConfigs()),
      { headers }
    );
  } catch (error) {
    return failure(error);
  }
}
export const Route = createFileRoute('/api/admin/support-emails')({
  server: { handlers: { GET, POST } },
});
