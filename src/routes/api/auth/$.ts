import { createFileRoute } from '@tanstack/react-router';
import { eq } from 'drizzle-orm';

import { getAuth } from '@/core/auth';
import { withEmailDelivery } from '@/core/auth/email-delivery';
import {
  clearStatusAccessCookie,
  statusAccessCookie,
  withStatusAuthAttempt,
} from '@/core/auth/status-access';
import { db } from '@/core/db';
import { publishBusinessNotice } from '@/core/notifications/events';
import { notificationStart } from '@/core/notifications/reconcile';
import { user } from '@/config/db/schema';
import { getAllConfigs } from '@/modules/config/service';
import { acquisitionCookieHeader } from '@/lib/acquisition-cookie';
import { m } from '@/paraglide/messages.js';
import {
  getLocale,
  locales,
  localizeHref,
  type Locale,
} from '@/paraglide/runtime.js';

// better-auth catch-all — the handler takes a standard Request and
// returns a standard Response, so it mounts directly.
async function handle(request: Request) {
  const configs = await getAllConfigs();
  const auth = getAuth(configs);
  const identityChange = /(?:change-email|verify-email)$/.test(
    new URL(request.url).pathname
  );
  const before = identityChange
    ? await auth.api.getSession({ headers: request.headers })
    : null;
  if (
    request.method === 'POST' &&
    /sign-up|one-tap|sign-in/.test(new URL(request.url).pathname)
  ) {
    try {
      await notificationStart();
    } catch {
      /* Optional notifications cannot block authentication. */
    }
  }
  const { result: attempt, failed: emailFailed } = await withEmailDelivery(() =>
    withStatusAuthAttempt<Response>(() => auth.handler(request))
  );
  const { result: response, blockedUserId } = attempt;
  if (emailFailed) {
    return Response.json(
      {
        code: 'EMAIL_DELIVERY_FAILED',
        message: new URL(request.url).pathname.endsWith(
          '/request-password-reset'
        )
          ? m['common.sign.verify_email_send_failed']()
          : m['common.sign.email_code_send_failed'](),
      },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
  if (blockedUserId) {
    const headers = new Headers({ 'Cache-Control': 'private, no-store' });
    // Keep OAuth state cleanup cookies, while never forwarding a normal session.
    for (const cookie of response.headers.getSetCookie()) {
      if (!/^(?:__Secure-)?better-auth\.session_(?:token|data)=/.test(cookie))
        headers.append('Set-Cookie', cookie);
    }
    headers.append(
      'Set-Cookie',
      await statusAccessCookie(blockedUserId, request)
    );
    if (request.method === 'GET') {
      const selected = request.headers
        .get('cookie')
        ?.split(';')
        .map((v) => v.trim())
        .find((v) => v.startsWith('PARAGLIDE_LOCALE='))
        ?.slice('PARAGLIDE_LOCALE='.length);
      headers.set(
        'Location',
        localizeHref('/account-status', {
          locale: locales.includes(selected as Locale)
            ? (selected as Locale)
            : getLocale(),
        })
      );
      return new Response(null, { status: 303, headers });
    }
    return Response.json(
      { code: 'ACCOUNT_RESTRICTED', message: 'ACCOUNT_RESTRICTED' },
      { status: 403, headers }
    );
  }
  if (response.ok && before?.user) {
    try {
      const [after] = await db()
        .select({ email: user.email, updatedAt: user.updatedAt })
        .from(user)
        .where(eq(user.id, before.user.id))
        .limit(1);
      if (after && after.email !== before.user.email)
        await publishBusinessNotice({
          userId: before.user.id,
          type: 'security_changed',
          sourceId: `email:${before.user.id}:${after.updatedAt.getTime()}`,
          payload: { change: 'email' },
        });
    } catch {
      console.warn('[notifications] security event deferred');
    }
  }
  const establishesSession = response.headers
    .getSetCookie()
    .some((value: string) =>
      /^(?:__Secure-)?better-auth\.session_token=/.test(value)
    );
  if (
    establishesSession ||
    (response.ok && new URL(request.url).pathname.endsWith('/sign-out'))
  ) {
    const headers = new Headers(response.headers);
    headers.append('Set-Cookie', clearStatusAccessCookie(request));
    headers.append('Set-Cookie', acquisitionCookieHeader(request));
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
  return response;
}

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: ({ request }) => handle(request),
      POST: ({ request }) => handle(request),
    },
  },
});
