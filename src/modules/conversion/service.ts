import { and, desc, eq, gte, like, lt, or, sql } from 'drizzle-orm';

import { db } from '@/core/db';
import {
  conversionEvent,
  user,
  userAcquisition,
  userRegistrationLocation,
} from '@/config/db/schema';
import {
  summarizeConversion,
  type ConversionEventView,
  type ConversionUser,
} from '@/lib/conversion-report';

export async function conversionReport(params: {
  from: Date;
  to: Date;
  windowDays: number;
  page: number;
  search: string;
  source: string;
  country: string;
  method: string;
  stage?: string;
  membership?: string;
}) {
  const { from, to, windowDays, page, search, source, country, method } =
    params;
  const previousStart = new Date(+from - (+to - +from));
  const users: ConversionUser[] = await db()
    .select({
      id: user.id,
      email: user.email,
      createdAt: user.createdAt,
      source: userAcquisition.source,
      method: userAcquisition.signupMethod,
      country: userRegistrationLocation.countryCode,
    })
    .from(user)
    .leftJoin(userAcquisition, eq(userAcquisition.userId, user.id))
    .leftJoin(
      userRegistrationLocation,
      eq(userRegistrationLocation.userId, user.id)
    )
    .where(
      and(
        gte(user.createdAt, previousStart),
        lt(user.createdAt, to),
        search
          ? or(like(user.email, `%${search}%`), eq(user.id, search))
          : undefined,
        source ? eq(userAcquisition.source, source) : undefined,
        country ? eq(userRegistrationLocation.countryCode, country) : undefined,
        method ? eq(userAcquisition.signupMethod, method) : undefined
      )
    )
    .orderBy(desc(user.createdAt));
  // Join against the cohort in SQL rather than building an unbounded IN list.
  const events: ConversionEventView[] = await db()
    .select({
      id: conversionEvent.id,
      userId: conversionEvent.userId,
      kind: conversionEvent.kind,
      reference: conversionEvent.reference,
      detail: conversionEvent.detail,
      occurredAt: conversionEvent.occurredAt,
    })
    .from(conversionEvent)
    .innerJoin(user, eq(conversionEvent.userId, user.id))
    .where(and(gte(user.createdAt, previousStart), lt(user.createdAt, to)));
  const current = summarizeConversion(
    users.filter((u) => +new Date(u.createdAt) >= +from),
    events,
    windowDays
  );
  const previous = summarizeConversion(
    users.filter((u) => +new Date(u.createdAt) < +from),
    events,
    windowDays
  );
  const stageIndex = ['signup', 'purchase_click', 'checkout', 'paid'].indexOf(
    params.stage || ''
  );
  const filteredRows =
    stageIndex < 0
      ? current.rows
      : current.rows.filter((u) =>
          params.membership === 'excluded'
            ? !u.reached[stageIndex]
            : u.reached[stageIndex]
        );
  return {
    ...current,
    rowTotal: filteredRows.length,
    previous: { total: previous.total, paidUsers: previous.paidUsers },
    rows: filteredRows.slice((page - 1) * 20, page * 20),
    page,
    pages: Math.max(1, Math.ceil(filteredRows.length / 20)),
  };
}

export async function userTimeline(userId: string, page: number) {
  const [profile] = await db()
    .select({ id: user.id, email: user.email, createdAt: user.createdAt })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  if (!profile) return null;
  const [count] = await db()
    .select({ total: sql<number>`count(*)` })
    .from(conversionEvent)
    .where(eq(conversionEvent.userId, userId));
  const events = await db()
    .select()
    .from(conversionEvent)
    .where(eq(conversionEvent.userId, userId))
    .orderBy(desc(conversionEvent.occurredAt), desc(conversionEvent.id))
    .limit(50)
    .offset((page - 1) * 50);
  return { profile, events, total: Number(count.total), page };
}
