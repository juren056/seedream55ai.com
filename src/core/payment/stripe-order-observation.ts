import type Stripe from 'stripe';

import type { StripeOrderObservation } from '@/lib/admin-order-summary';

const ref = (value: string | { id?: string } | null | undefined) =>
  typeof value === 'string' ? value : value?.id;
const options = { timeout: 8000, maxNetworkRetries: 0 };

/** Read-only provider reconciliation. Never confirms, cancels or retries a payment. */
export async function observeStripeCheckout(
  client: Stripe,
  sessionId: string,
  linkedIntentId?: string
): Promise<StripeOrderObservation> {
  const session = await client.checkout.sessions.retrieve(
    sessionId,
    {},
    options
  );
  let intentId = ref(session.payment_intent) || linkedIntentId;
  let invoiceId = ref(session.invoice);
  if (!intentId && !invoiceId && session.subscription) {
    const sub = await client.subscriptions.retrieve(
      ref(session.subscription)!,
      {},
      options
    );
    invoiceId = ref(sub.latest_invoice);
  }
  if (!intentId && invoiceId) {
    const invoice = await client.invoices.retrieve(
      invoiceId,
      { expand: ['payments'] },
      options
    );
    // Never attribute a renewal's failed payment to the original purchase.
    if (
      invoice.billing_reason === 'subscription_create' ||
      session.mode !== 'subscription'
    ) {
      intentId = ref(
        invoice.payments?.data.find((p) => p.is_default)?.payment.payment_intent
      );
    }
  }
  const intent = intentId
    ? await client.paymentIntents.retrieve(
        intentId,
        { expand: ['latest_charge'] },
        options
      )
    : undefined;
  const charge =
    intent?.latest_charge && typeof intent.latest_charge !== 'string'
      ? intent.latest_charge
      : undefined;
  const paid =
    session.payment_status === 'paid' ||
    (session.status === 'complete' &&
      session.payment_status === 'no_payment_required');
  const status = paid
    ? 'paid'
    : session.status === 'expired'
      ? 'expired'
      : intent?.status === 'canceled'
        ? 'canceled'
        : intent?.last_payment_error
          ? 'failed'
          : session.status === 'complete' || intent?.status === 'processing'
            ? 'pending'
            : 'created';
  return {
    sessionId,
    paymentIntentId: intentId,
    status,
    originalAmount: session.amount_subtotal,
    discountAmount: session.total_details?.amount_discount ?? null,
    payableAmount: session.amount_total,
    currency: session.currency || '',
    failureCode: intent?.last_payment_error?.code,
    declineCode: intent?.last_payment_error?.decline_code,
    riskLevel: charge?.outcome?.risk_level,
    cancellationReason: intent?.cancellation_reason ?? undefined,
    checkedAt: Date.now(),
  };
}

export const STRIPE_ORDER_OBSERVATION_EVENTS = [
  'checkout.session.expired',
  'checkout.session.async_payment_failed',
  'payment_intent.payment_failed',
  'payment_intent.canceled',
  'invoice.payment_failed',
];

/** Resolve initial subscription attempts through InvoicePayment, not customer email. */
export async function checkoutForStripeEvent(
  client: Stripe,
  event: Stripe.Event,
  resolveOrderSession?: (orderNo: string) => Promise<string | undefined>
): Promise<string | undefined> {
  if (!STRIPE_ORDER_OBSERVATION_EVENTS.includes(event.type)) return;
  const objectId = (event.data.object as { id?: string }).id;
  if (!objectId) return;
  if (event.type.startsWith('checkout.session.')) return objectId;
  let invoiceId: string | undefined;
  if (event.type.startsWith('payment_intent.')) {
    const id = objectId;
    const direct = await client.checkout.sessions.list(
      { payment_intent: id, limit: 2 },
      options
    );
    if (direct.data.length === 1) return direct.data[0].id;
    const payments = await client.invoicePayments.list(
      { payment: { type: 'payment_intent', payment_intent: id }, limit: 2 },
      options
    );
    if (payments.data.length !== 1) return;
    invoiceId = ref(payments.data[0].invoice);
  } else invoiceId = objectId;
  if (!invoiceId) return;
  const invoice = await client.invoices.retrieve(invoiceId, {}, options);
  if (invoice.billing_reason !== 'subscription_create') return;
  const subscriptionId = ref(
    invoice.parent?.subscription_details?.subscription
  );
  if (!subscriptionId) return;
  const orderNo = invoice.parent?.subscription_details?.metadata?.order_no;
  if (orderNo && resolveOrderSession) {
    const localSession = await resolveOrderSession(orderNo);
    if (localSession) {
      const checkout = await client.checkout.sessions.retrieve(
        localSession,
        {},
        options
      );
      if (
        checkout.metadata?.order_no === orderNo &&
        ref(checkout.customer) === ref(invoice.customer)
      )
        return localSession;
    }
  }
  const sessions = await client.checkout.sessions.list(
    { subscription: subscriptionId, limit: 2 },
    options
  );
  return sessions.data.length === 1 ? sessions.data[0].id : undefined;
}
