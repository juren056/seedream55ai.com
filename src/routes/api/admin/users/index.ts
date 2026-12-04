import { createFileRoute } from '@tanstack/react-router';
import {
  and,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  type SQL,
} from 'drizzle-orm';

import { adminUserSearch } from '@/core/admin-user-search';
import { getAuth } from '@/core/auth';
import { db } from '@/core/db';
import {
  user,
  userAccountState,
  userAcquisition,
  userRegistrationLocation,
  userSafetyState,
} from '@/config/db/schema';
import {
  acquisitionFilters,
  acquisitionView,
} from '@/modules/acquisition/service';
import { getBalance } from '@/modules/credits/service';
import { getUserViolationCooldowns } from '@/modules/images/content-safety';
import { hasPermission } from '@/modules/rbac/service';
import { effectiveGenerationStatus } from '@/lib/account-status-view';
import { respData, respErr } from '@/lib/resp';

async function GET({ request }: { request: Request }) {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return respErr('Unauthorized');

    const isAdmin = await hasPermission(session.user.id, 'admin.users.read');
    if (!isAdmin) return respErr('Forbidden');

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const pageSize = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get('pageSize') || '10'))
    );
    const offset = (page - 1) * pageSize;
    const search = searchParams.get('search');
    const userId = searchParams.get('userId');
    const createdAfter = Number(searchParams.get('createdAfter'));

    const conditions: SQL[] = [];
    if (userId) conditions.push(eq(user.id, userId));
    if (Number.isFinite(createdAfter) && createdAfter > 0) {
      conditions.push(gte(user.createdAt, new Date(createdAfter)));
    }
    const searchWhere = await adminUserSearch(search || '');
    if (searchWhere) conditions.push(searchWhere);
    const acquisitionWhere = acquisitionFilters(searchParams);
    if (acquisitionWhere) conditions.push(acquisitionWhere);
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [totalResult] = await db()
      .select({ count: count() })
      .from(user)
      .leftJoin(userAcquisition, eq(userAcquisition.userId, user.id))
      .leftJoin(
        userRegistrationLocation,
        eq(userRegistrationLocation.userId, user.id)
      )
      .where(where);
    const total = totalResult.count;

    const users = await db()
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        image: user.image,
        createdAt: user.createdAt,
        acquisition: getTableColumns(userAcquisition),
        registrationCountry: userRegistrationLocation.countryCode,
        registrationIp: userRegistrationLocation.ipAddress,
        accountStatus: userAccountState.status,
        accountReasonCode: userAccountState.reasonCode,
        accountSuspendedUntil: userAccountState.suspendedUntil,
        accountVersion: userAccountState.version,
        generationStatus: userSafetyState.status,
        generationRestrictedUntil: userSafetyState.restrictedUntil,
        strikePoints: userSafetyState.strikePoints,
        warningCount: userSafetyState.warningCount,
      })
      .from(user)
      .leftJoin(userAcquisition, eq(userAcquisition.userId, user.id))
      .leftJoin(
        userRegistrationLocation,
        eq(userRegistrationLocation.userId, user.id)
      )
      .leftJoin(userAccountState, eq(userAccountState.userId, user.id))
      .leftJoin(userSafetyState, eq(userSafetyState.userId, user.id))
      .where(where)
      .orderBy(desc(user.createdAt))
      .limit(pageSize)
      .offset(offset);

    const now = new Date();
    const cooldowns = await getUserViolationCooldowns(
      users.map((u: (typeof users)[number]) => u.id),
      now.getTime()
    );
    const generationFor = (u: (typeof users)[number]) =>
      effectiveGenerationStatus(
        {
          status: u.generationStatus ?? 'active',
          restrictedUntil: u.generationRestrictedUntil,
        },
        cooldowns.get(u.id)?.restrictedUntil ?? null,
        now
      );
    const withCredits = await Promise.all(
      users.map(async (u: (typeof users)[number]) => ({
        ...u,
        acquisition: acquisitionView(u.acquisition),
        accountStatus: u.accountStatus ?? 'active',
        accountReasonCode: u.accountReasonCode ?? '',
        accountSuspendedUntil: u.accountSuspendedUntil ?? null,
        accountVersion: u.accountVersion ?? 0,
        generationStatus: generationFor(u).status,
        generationRestrictedUntil: generationFor(u).until,
        strikePoints: u.strikePoints ?? 0,
        warningCount: u.warningCount ?? 0,
        credits: await getBalance(u.id),
      }))
    );

    return respData(
      { items: withCredits, total },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error: any) {
    return respErr(error.message || 'Internal error');
  }
}

export const Route = createFileRoute('/api/admin/users/')({
  server: {
    handlers: { GET },
  },
});
