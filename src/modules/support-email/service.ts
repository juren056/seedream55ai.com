import { count, desc, eq, getTableColumns } from 'drizzle-orm';

import { db } from '@/core/db';
import { deliverSupportEmail } from '@/core/email/support-delivery';
import { supportEmail } from '@/config/db/support-email-schema';
import { sendSupportEmailSchema } from '@/lib/support-email';

export class SupportEmailError extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message);
  }
}
type MailConfig = {
  resend_api_key?: string;
  resend_sender_email?: string;
  email_provider?: string;
};
export function supportMailConfig(config: MailConfig) {
  const sender = config.resend_sender_email?.trim() || '';
  const address = sender.match(/<([^<>]+)>/)?.[1] || sender;
  const configured =
    (config.email_provider || 'resend') === 'resend' &&
    !!config.resend_api_key &&
    !/[\r\n]/.test(sender) &&
    /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(address);
  return { sender, configured };
}
function view<
  T extends { status: string; createdAt: Date; completedAt: Date | null },
>(row: T) {
  return {
    ...row,
    status:
      row.status === 'sending' &&
      Date.now() - (row.completedAt || row.createdAt).getTime() > 60000
        ? 'unknown'
        : row.status,
  };
}
export async function getSupportEmail(id: string) {
  const [row] = await db()
    .select()
    .from(supportEmail)
    .where(eq(supportEmail.id, id))
    .limit(1);
  if (!row) throw new SupportEmailError('support_email.not_found', 404);
  return view(row);
}
export async function listSupportEmails(page: number) {
  const { body: _body, ...columns } = getTableColumns(supportEmail);
  const [items, total] = await Promise.all([
    db()
      .select(columns)
      .from(supportEmail)
      .orderBy(desc(supportEmail.createdAt), desc(supportEmail.id))
      .limit(10)
      .offset((page - 1) * 10),
    db().select({ value: count() }).from(supportEmail),
  ]);
  return { items: items.map(view), total: Number(total[0].value) };
}
export async function sendSupportEmail(
  actor: { id: string; email: string },
  input: unknown,
  config: MailConfig
) {
  const parsed = sendSupportEmailSchema.parse(input);
  const existing = await db()
    .select()
    .from(supportEmail)
    .where(eq(supportEmail.id, parsed.requestId))
    .limit(1);
  const sameRequest = (row: typeof supportEmail.$inferSelect) => {
    if (
      row.actorId !== actor.id ||
      row.recipient !== parsed.recipient ||
      row.subject !== parsed.subject ||
      row.body !== parsed.body
    )
      throw new SupportEmailError('support_email.conflict', 409);
    return view(row);
  };
  if (existing[0]) return sameRequest(existing[0]);
  const { sender, configured } = supportMailConfig(config);
  if (!configured)
    throw new SupportEmailError('support_email.not_configured', 409);
  // Durable claim before external side effect. Only one concurrent request sends.
  const inserted = await db()
    .insert(supportEmail)
    .values({
      id: parsed.requestId,
      actorId: actor.id,
      actorEmail: actor.email,
      recipient: parsed.recipient,
      subject: parsed.subject,
      body: parsed.body,
      sender,
      status: 'sending',
      createdAt: new Date(),
    })
    .onConflictDoNothing()
    .returning();
  if (!inserted[0]) {
    const [row] = await db()
      .select()
      .from(supportEmail)
      .where(eq(supportEmail.id, parsed.requestId))
      .limit(1);
    return sameRequest(row);
  }
  const outcome = await deliverSupportEmail(config.resend_api_key!, {
    ...parsed,
    id: parsed.requestId,
    sender,
  });
  await db()
    .update(supportEmail)
    .set({ ...outcome, completedAt: new Date() })
    .where(eq(supportEmail.id, parsed.requestId));
  return getSupportEmail(parsed.requestId);
}
