import { getUuid } from '@/lib/hash';

type Statement = { bind(...values: unknown[]): Statement };
export type AnnualD1 = {
  prepare(query: string): Statement;
  batch(queries: Statement[]): Promise<Array<{ meta?: { changes?: number } }>>;
};
export function annualD1(): AnnualD1 | undefined {
  const runtime = globalThis as typeof globalThis & {
    __CF_ENV__?: { DB?: AnnualD1 };
    __env__?: { DB?: AnnualD1 };
  };
  return (runtime.__CF_ENV__ ?? runtime.__env__)?.DB;
}

/** One conditional insert is atomic even though interactive D1 transactions
 * are unavailable. A refund/status change invalidates the source snapshot. */
export function annualCreditInsert(
  binding: AnnualD1,
  p: {
    userId: string;
    userEmail: string;
    orderNo: string;
    subscriptionNo: string;
    transactionNo: string;
    credits: number;
    expiresAt: Date;
    description: string;
    metadata: string;
    now: Date;
    expectedOrderStatus: string;
    expectedPaymentResult: string;
  }
) {
  const balance = `COALESCE((SELECT SUM(remaining_credits) FROM credit WHERE user_id=? AND transaction_type='grant' AND status='active' AND remaining_credits>0 AND deleted_at IS NULL AND (expires_at IS NULL OR expires_at>?)),0)`;
  return binding
    .prepare(
      `INSERT INTO credit
    (id,user_id,user_email,order_no,subscription_no,transaction_no,transaction_type,transaction_scene,credits,remaining_credits,balance_before,balance_after,expires_at,status,description,metadata,created_at,updated_at)
    SELECT ?,?,?,?,?,?,'grant','subscription',?,?,${balance},${balance}+?,?,?, ?,?,?,?
    WHERE EXISTS(SELECT 1 FROM "order" WHERE order_no=? AND user_id=? AND status=? AND COALESCE(payment_result,'')=?)
    AND EXISTS(SELECT 1 FROM subscription WHERE subscription_no=? AND user_id=? AND status IN ('active','pending_cancel') AND deleted_at IS NULL AND COALESCE(canceled_reason_type,'') NOT IN ('refund','payment_dispute') AND current_period_end>?)
    ON CONFLICT(transaction_no) DO NOTHING`
    )
    .bind(
      getUuid(),
      p.userId,
      p.userEmail,
      p.orderNo,
      p.subscriptionNo,
      p.transactionNo,
      p.credits,
      p.credits,
      p.userId,
      p.now.getTime(),
      p.userId,
      p.now.getTime(),
      p.credits,
      p.expiresAt.getTime(),
      p.credits > 0 ? 'active' : 'expired',
      p.description,
      p.metadata,
      p.now.getTime(),
      p.now.getTime(),
      p.orderNo,
      p.userId,
      p.expectedOrderStatus,
      p.expectedPaymentResult,
      p.subscriptionNo,
      p.userId,
      p.now.getTime()
    );
}
