import { and, asc, eq, isNull, sql } from 'drizzle-orm';

import { db } from '@/core/db';
import { configuredD1Binding } from '@/core/db/d1';
import { credit, user } from '@/config/db/schema';

export type HistoryRow = {
  id: string;
  userId: string;
  userEmail: string | null;
  transactionNo: string;
  transactionType: string;
  transactionScene: string | null;
  credits: number;
  remainingCredits: number;
  balanceBefore: number | null;
  balanceAfter: number | null;
  description: string | null;
  expiresAt: Date | null;
  mixedExpiresAt: boolean;
  status: string;
  createdAt: Date;
};
type Options = {
  userId?: string;
  page?: number;
  pageSize?: number;
  transactionType?: string | null;
  status?: string | null;
  search?: string | null;
};

/** Read-only underlying lots for an administrator's grouped refund. */
export async function refundHistoryDetails(debitId: string): Promise<
  Array<{
    id: string;
    transactionNo: string;
    sourceCreditId: string;
    credits: number;
    transactionScene: string | null;
    orderNo: string | null;
    subscriptionNo: string | null;
    expiresAt: Date | null;
    createdAt: Date;
  }>
> {
  const [debit] = await db()
    .select()
    .from(credit)
    .where(
      and(
        eq(credit.id, debitId),
        eq(credit.transactionType, 'consume'),
        isNull(credit.deletedAt)
      )
    )
    .limit(1);
  if (!debit) return [];
  const prefix = `restore:${debit.transactionNo}:`;
  const rows = await db()
    .select()
    .from(credit)
    .where(
      and(
        eq(credit.userId, debit.userId),
        eq(credit.transactionType, 'grant'),
        isNull(credit.deletedAt),
        sql`substr(${credit.transactionNo},1,${prefix.length})=${prefix}`
      )
    )
    .orderBy(asc(credit.createdAt), asc(credit.id));
  return rows.map((row: typeof credit.$inferSelect) => ({
    id: row.id,
    transactionNo: row.transactionNo,
    sourceCreditId: row.transactionNo.slice(prefix.length),
    credits: row.credits,
    transactionScene: row.transactionScene,
    orderNo: row.orderNo,
    subscriptionNo: row.subscriptionNo,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
  }));
}

/** Group before filtering/pagination. Restored lots remain untouched and spendable only once. */
export async function creditHistory(
  options: Options = {}
): Promise<{ total: number; items: HistoryRow[] }> {
  const page = Math.max(1, options.page || 1),
    pageSize = Math.max(1, Math.min(100, options.pageSize || 20));
  const binding = configuredD1Binding();
  if (binding) {
    const cte = `WITH source AS (
      SELECT c.*,COALESCE(NULLIF(c.user_email,''),u.email) AS owner_email,
        CASE WHEN c.transaction_type='grant' THEN COALESCE(
          CASE WHEN json_valid(c.metadata) THEN json_extract(c.metadata,'$.restoredFromConsumeId') END,
          CASE WHEN c.transaction_no LIKE 'restore:%:%' THEN
            (SELECT d.id FROM credit d WHERE d.user_id=c.user_id AND d.transaction_type='consume' AND d.transaction_no=substr(c.transaction_no,9,instr(substr(c.transaction_no,9),':')-1)) END
        ) END AS refund_parent
      FROM credit c LEFT JOIN user u ON u.id=c.user_id
      WHERE c.deleted_at IS NULL ${options.userId ? 'AND c.user_id=?' : ''}
    ), grouped AS (
      SELECT CASE WHEN refund_parent IS NOT NULL THEN 'refund:'||refund_parent ELSE MIN(id) END AS id,
        user_id,MIN(owner_email) user_email,
        CASE WHEN refund_parent IS NOT NULL THEN 'refund:'||COALESCE((SELECT d.transaction_no FROM credit d WHERE d.id=refund_parent AND d.user_id=source.user_id),refund_parent) ELSE MIN(transaction_no) END transaction_no,
        MIN(transaction_type) transaction_type,
        CASE WHEN refund_parent IS NOT NULL THEN 'refund' ELSE MIN(transaction_scene) END transaction_scene,
        SUM(credits) credits,SUM(remaining_credits) remaining_credits,
        CASE WHEN refund_parent IS NULL OR MIN(CASE WHEN json_valid(metadata) THEN COALESCE(json_extract(metadata,'$.refundVersion'),0) ELSE 0 END)=2 OR (COUNT(balance_before)=COUNT(*) AND COUNT(balance_after)=COUNT(*) AND MAX(balance_after)-MIN(balance_before)=SUM(credits)) THEN MIN(balance_before) END balance_before,
        CASE WHEN refund_parent IS NULL OR MIN(CASE WHEN json_valid(metadata) THEN COALESCE(json_extract(metadata,'$.refundVersion'),0) ELSE 0 END)=2 OR (COUNT(balance_before)=COUNT(*) AND COUNT(balance_after)=COUNT(*) AND MAX(balance_after)-MIN(balance_before)=SUM(credits)) THEN MAX(balance_after) END balance_after,
        CASE WHEN refund_parent IS NOT NULL THEN 'Credits restored after failed task' ELSE MIN(description) END description,
        CASE WHEN COUNT(DISTINCT COALESCE(expires_at,-1))=1 THEN MAX(expires_at) END expires_at,
        CASE WHEN COUNT(DISTINCT COALESCE(expires_at,-1))>1 THEN 1 ELSE 0 END mixed_expiries,
        CASE WHEN refund_parent IS NOT NULL THEN 'active' ELSE MIN(status) END status,
        MAX(created_at) created_at,
        GROUP_CONCAT(transaction_no,' ') search_numbers
      FROM source GROUP BY user_id,CASE WHEN refund_parent IS NOT NULL THEN 'refund:'||refund_parent ELSE 'row:'||id END
    )`;
    const where: string[] = [],
      args: unknown[] = options.userId ? [options.userId] : [];
    if (options.transactionType) {
      where.push('transaction_type=?');
      args.push(options.transactionType);
    }
    if (options.status) {
      where.push('status=?');
      args.push(options.status);
    }
    if (options.search) {
      where.push(
        '(transaction_no LIKE ? OR user_email LIKE ? OR description LIKE ? OR search_numbers LIKE ?)'
      );
      args.push(...Array(4).fill('%' + options.search + '%'));
    }
    const filter = where.length ? ' WHERE ' + where.join(' AND ') : '';
    const results = await binding.batch([
      binding
        .prepare(cte + ' SELECT COUNT(*) AS total FROM grouped' + filter)
        .bind(...args),
      binding
        .prepare(
          cte +
            ' SELECT * FROM grouped' +
            filter +
            ' ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?'
        )
        .bind(...args, pageSize, (page - 1) * pageSize),
    ]);
    return {
      total: Number(results[0].results[0].total),
      items: results[1].results.map(
        (r: any): HistoryRow => ({
          id: r.id,
          userId: r.user_id,
          userEmail: r.user_email,
          transactionNo: r.transaction_no,
          transactionType: r.transaction_type,
          transactionScene: r.transaction_scene,
          credits: r.credits,
          remainingCredits: r.remaining_credits,
          balanceBefore:
            r.balance_before ??
            (r.transaction_type === 'consume'
              ? r.remaining_credits - r.credits
              : null),
          balanceAfter:
            r.balance_after ??
            (r.transaction_type === 'consume' ? r.remaining_credits : null),
          description: r.description,
          expiresAt: r.expires_at === null ? null : new Date(r.expires_at),
          mixedExpiresAt: !!r.mixed_expiries,
          status: r.status,
          createdAt: new Date(r.created_at),
        })
      ),
    };
  }
  // Portable fallback for non-D1 backends, preserving identical grouping semantics.
  const rows = await db()
    .select({ entry: credit, email: user.email })
    .from(credit)
    .leftJoin(user, eq(credit.userId, user.id))
    .where(options.userId ? eq(credit.userId, options.userId) : undefined);
  const byTransaction = new Map(
    rows.map((r: any) => [
      r.entry.userId + ':' + r.entry.transactionNo,
      r.entry.id,
    ])
  );
  const byId = new Map(rows.map((r: any) => [r.entry.id, r.entry]));
  const groups = new Map<string, any[]>();
  for (const { entry, email } of rows) {
    if (entry.deletedAt || (options.userId && entry.userId !== options.userId))
      continue;
    let parent: string | undefined;
    if (entry.transactionType === 'grant') {
      try {
        parent = JSON.parse(entry.metadata || '{}').restoredFromConsumeId;
      } catch {
        /* old malformed metadata */
      }
      parent ||= byTransaction.get(
        entry.userId + ':' + entry.transactionNo.match(/^restore:([^:]+):/)?.[1]
      ) as string | undefined;
    }
    const key = entry.userId + ':' + (parent ? 'refund:' + parent : entry.id);
    const group = groups.get(key) || [];
    group.push({ ...entry, userEmail: entry.userEmail || email, parent });
    groups.set(key, group);
  }
  const grouped = [...groups.values()]
    .map((group) => {
      const first = group[0],
        parent = first.parent;
      const proven = group.every((r) => {
        try {
          return JSON.parse(r.metadata || '{}').refundVersion === 2;
        } catch {
          return false;
        }
      });
      const amount = group.reduce((n, r) => n + r.credits, 0);
      const before = group.every((r) => r.balanceBefore !== null)
        ? Math.min(...group.map((r) => r.balanceBefore))
        : null;
      const after = group.every((r) => r.balanceAfter !== null)
        ? Math.max(...group.map((r) => r.balanceAfter))
        : null;
      const mixed =
        new Set(group.map((r) => r.expiresAt?.getTime() ?? null)).size > 1;
      return {
        ...first,
        id: parent ? 'refund:' + parent : first.id,
        transactionNo: parent
          ? 'refund:' + ((byId.get(parent) as any)?.transactionNo || parent)
          : first.transactionNo,
        transactionScene: parent ? 'refund' : first.transactionScene,
        credits: amount,
        remainingCredits: group.reduce((n, r) => n + r.remainingCredits, 0),
        balanceBefore:
          parent &&
          !proven &&
          (before === null || after === null || after - before !== amount)
            ? null
            : (before ??
              (first.transactionType === 'consume'
                ? first.remainingCredits - first.credits
                : null)),
        balanceAfter:
          parent &&
          !proven &&
          (before === null || after === null || after - before !== amount)
            ? null
            : (after ??
              (first.transactionType === 'consume'
                ? first.remainingCredits
                : null)),
        status: parent ? 'active' : first.status,
        description: parent
          ? 'Credits restored after failed task'
          : first.description,
        expiresAt: mixed ? null : first.expiresAt,
        mixedExpiresAt: mixed,
        createdAt: new Date(
          Math.max(...group.map((r) => r.createdAt.getTime()))
        ),
        searchNumbers: group.map((r) => r.transactionNo).join(' '),
      };
    })
    .filter(
      (r) =>
        (!options.transactionType ||
          r.transactionType === options.transactionType) &&
        (!options.status || r.status === options.status) &&
        (!options.search ||
          [r.transactionNo, r.userEmail, r.description, r.searchNumbers].some(
            (v) =>
              String(v || '')
                .toLowerCase()
                .includes(options.search!.toLowerCase())
          ))
    )
    .sort(
      (a, b) =>
        b.createdAt.getTime() - a.createdAt.getTime() ||
        b.id.localeCompare(a.id)
    );
  return {
    total: grouped.length,
    items: grouped.slice(
      (page - 1) * pageSize,
      page * pageSize
    ) as HistoryRow[],
  };
}
