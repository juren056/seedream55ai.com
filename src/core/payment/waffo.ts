import {
  verifyWebhook,
  WaffoPancake,
  type WebhookEvent,
  type WebhookEventData,
} from '@waffo/pancake-ts';

import { readWaffoConfig, safeWaffoCheckoutUrl } from '@/lib/waffo-config';

import {
  PaymentEventType,
  PaymentInterval,
  PaymentStatus,
  PaymentType,
  SubscriptionCycleType,
  SubscriptionStatus,
  type PaymentEvent,
  type PaymentOrder,
  type PaymentProvider,
  type PaymentSession,
} from './types';

type WaffoConfig = NonNullable<ReturnType<typeof readWaffoConfig>>;
type Product = {
  id: string;
  status: string;
  billingPeriod?: string;
  prices: { currency: string; priceInfo: { amount: string } }[];
};
type Charge = {
  id: string;
  status: string;
  periodNumber?: number;
  createdAt: string;
  amount?: string;
  refundedAmount?: string;
  snapshotAmountDetails?: { currency: string; subtotal: string; total: string };
  refunds?: {
    id: string;
    status: string;
    requestedAmountDetails: { currency: string; amount: string };
  }[];
};

export class WaffoWebhookVerificationError extends Error {}

function cents(value: unknown) {
  if (typeof value !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(value))
    return NaN;
  const [units, fraction = ''] = value.split('.');
  const result = Number(units) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(result) ? result : NaN;
}

function date(value?: string) {
  const result = new Date(value || '');
  return Number.isFinite(result.getTime()) ? result : undefined;
}

function interval(value?: string) {
  if (value === 'monthly') return PaymentInterval.MONTH;
  if (value === 'yearly') return PaymentInterval.YEAR;
  return undefined;
}

export class WaffoProvider implements PaymentProvider {
  readonly name = 'waffo';
  private readonly client: WaffoPancake;

  constructor(
    readonly configs: WaffoConfig,
    transport?: typeof fetch
  ) {
    this.client = new WaffoPancake({
      merchantId: configs.merchantId,
      privateKey: configs.privateKey,
      environment: configs.environment,
      fetch: transport,
    });
  }

  private async query<T>(
    query: string,
    variables: Record<string, string>
  ): Promise<T> {
    const result = await this.client.graphql.query<T>({ query, variables });
    if (!result.data || result.errors?.length)
      throw new Error('Waffo verification query failed');
    return result.data;
  }

  async checkConnection() {
    const { store } = await this.query<{
      store: { id: string; status: string } | null;
    }>('query ($id: String!) { store(id: $id) { id status } }', {
      id: this.configs.storeId,
    });
    if (store?.id !== this.configs.storeId || store.status !== 'active')
      throw new Error('Waffo store is not active');
  }

  async createPayment({ order }: { order: PaymentOrder }) {
    const productId = this.configs.products[order.productId || ''];
    const orderNo = order.orderNo;
    const amount = order.price?.amount;
    const recurring = order.type === PaymentType.SUBSCRIPTION;
    if (
      !productId ||
      !orderNo ||
      !amount ||
      !Number.isSafeInteger(amount) ||
      amount < 1 ||
      order.price?.currency.toLowerCase() !== 'usd' ||
      !order.customer?.email ||
      !order.customer.id ||
      order.checkoutUi === 'embedded' ||
      order.welcomeOffer
    ) {
      throw new Error('This product is unavailable with Waffo');
    }
    // Validate the product belongs to this store and has the same regular price.
    // No override for subscriptions: Waffo must renew at the published price.
    const catalog = await this.query<{ products: Product[] }>(
      `query ($store: String!) {
        products: ${recurring ? 'subscriptionProducts' : 'onetimeProducts'}(storeId: $store) {
          id status ${recurring ? 'billingPeriod' : ''} prices { currency priceInfo { amount } }
        }
      }`,
      { store: this.configs.storeId }
    );
    const product = catalog.products?.find((item) => item.id === productId);
    const price = product?.prices.find((item) => item.currency === 'USD');
    if (
      product?.status !== 'active' ||
      cents(price?.priceInfo.amount) !== amount ||
      (recurring &&
        (!interval(product.billingPeriod) ||
          interval(product.billingPeriod) !== order.plan?.interval))
    ) {
      throw new Error('Waffo product settings do not match the site catalog');
    }

    const params = {
      productId,
      currency: 'USD',
      buyerEmail: order.customer.email,
      buyerIdentity: order.customer.id,
      successUrl: order.successUrl,
      orderMerchantExternalId: orderNo,
      metadata: {
        order_no: orderNo,
        product_id: order.productId!,
        billing_type: recurring ? 'subscription' : 'one-time',
      },
      expiresInSeconds: 1800,
      ...(recurring ? { withTrial: false } : {}),
    };
    const result = await this.client.checkout.authenticated.create(params, {
      idempotencyKey: orderNo,
    });
    return {
      provider: this.name,
      checkoutInfo: {
        sessionId: result.sessionId,
        checkoutUrl: safeWaffoCheckoutUrl(result.checkoutUrl),
      },
      checkoutParams: params,
      checkoutResult: {
        productId,
        expires_at: Math.floor(Date.parse(result.expiresAt) / 1000),
      },
      metadata: params.metadata,
    };
  }

  // Returning from the cashier is not proof of payment.
  async getPaymentSession(): Promise<PaymentSession> {
    return { provider: this.name, paymentStatus: PaymentStatus.PROCESSING };
  }

  async getPaymentEvent({ req }: { req: Request }): Promise<PaymentEvent> {
    let event: WebhookEvent<WebhookEventData>;
    try {
      event = verifyWebhook<WebhookEventData>(
        await req.text(),
        req.headers.get('x-waffo-signature'),
        {
          environment: this.configs.environment,
        }
      );
    } catch {
      throw new WaffoWebhookVerificationError(
        'Invalid Waffo webhook signature'
      );
    }
    return this.normalizeEvent(event);
  }

  async normalizeEvent(
    event: WebhookEvent<WebhookEventData>
  ): Promise<PaymentEvent> {
    if (
      event.mode !== this.configs.environment ||
      event.storeId !== this.configs.storeId ||
      !event.eventId ||
      !event.id ||
      !date(event.timestamp)
    ) {
      throw new WaffoWebhookVerificationError('Invalid Waffo webhook source');
    }
    // Business-event IDs also deduplicate deliveries from multiple endpoint configurations.
    const eventResult = {
      id: `waffo:${event.eventType}:${event.eventId}`,
      type: event.eventType,
      timestamp: event.timestamp,
    };
    const d = event.data;
    const orderNo = d.orderMerchantExternalId || d.orderMetadata?.order_no;
    if (!orderNo || !d.orderId)
      return { eventType: PaymentEventType.UNKNOWN, eventResult };
    const base: PaymentSession = {
      provider: this.name,
      metadata: {
        orderNo,
        sku: d.orderMetadata?.product_id,
        buyerIdentity: d.merchantProvidedBuyerIdentity,
      },
      paymentResult: { waffoOrderId: d.orderId },
    };
    const paid = (
      paymentId: string,
      amount: number,
      subtotal: number,
      currency: string,
      paidAt: Date
    ) => {
      if (
        !paymentId ||
        currency !== 'USD' ||
        !Number.isSafeInteger(amount) ||
        !Number.isSafeInteger(subtotal) ||
        subtotal < 1 ||
        amount < subtotal
      ) {
        throw new Error('Waffo charge does not match a payable USD order');
      }
      base.paymentStatus = PaymentStatus.SUCCESS;
      base.paymentInfo = {
        paymentAmount: amount,
        amount: subtotal,
        paymentCurrency: 'usd',
        paymentEmail: d.buyerEmail,
        paymentUserId: d.merchantProvidedBuyerIdentity,
        paidAt,
        transactionId: paymentId,
        paymentIntentId: paymentId,
      };
    };
    if (event.eventType === 'order.completed') {
      if (d.paymentStatus !== 'succeeded')
        throw new Error('Waffo order has no successful charge');
      const total = cents(d.listPrice?.total);
      const actual = cents(d.chargedAmount);
      if (actual !== total)
        throw new Error('Waffo actual charge differs from its total');
      paid(
        d.paymentId || '',
        actual,
        cents(d.listPrice?.subtotal),
        d.currency,
        date(d.paymentDate) || date(event.timestamp)!
      );
      return {
        eventType: PaymentEventType.CHECKOUT_SUCCESS,
        eventResult,
        paymentSession: base,
      };
    }

    if (event.eventType === 'refund.succeeded') {
      if (!d.paymentId || d.currency !== 'USD')
        throw new Error('Waffo refund has no original payment');
      const recurring = d.orderMetadata?.billing_type === 'subscription';
      const result = await this.query<{ order: { payments: Charge[] } | null }>(
        `query ($id: String!) { order: ${recurring ? 'subscriptionOrder' : 'onetimeOrder'}(id: $id) {
          payments { id refundedAmount refunds { id status } }
        } }`,
        { id: d.orderId }
      );
      const payment = result.order?.payments.find((p) => p.id === d.paymentId);
      if (
        !payment?.refunds?.some(
          (r) => r.id === event.eventId && r.status === 'succeeded'
        )
      )
        throw new Error('Waffo refund is not visible yet');
      const refunded = cents(payment.refundedAmount);
      if (!Number.isSafeInteger(refunded) || refunded <= 0)
        throw new Error('Invalid Waffo refund amount');
      base.paymentInfo = {
        paymentAmount: 0,
        paymentCurrency: 'usd',
        paymentIntentId: d.paymentId,
      };
      base.paymentResult = { ...base.paymentResult, amount_refunded: refunded };
      return {
        eventType: PaymentEventType.PAYMENT_REFUNDED,
        eventResult,
        paymentSession: base,
      };
    }

    const status = (
      {
        'subscription.activated': SubscriptionStatus.ACTIVE,
        'subscription.renewed': SubscriptionStatus.ACTIVE,
        'subscription.recovered': SubscriptionStatus.ACTIVE,
        'subscription.canceling': SubscriptionStatus.PENDING_CANCEL,
        'subscription.uncanceled': SubscriptionStatus.ACTIVE,
        'subscription.past_due': SubscriptionStatus.PAST_DUE,
        'subscription.canceled': SubscriptionStatus.CANCELED,
      } as Record<string, SubscriptionStatus | undefined>
    )[event.eventType];
    if (!status) return { eventType: PaymentEventType.UNKNOWN, eventResult };
    const start = date(d.currentPeriodStart);
    const end = date(d.currentPeriodEnd);
    const billing = interval(d.billingPeriod);
    if (!start || !end || end <= start || !billing)
      throw new Error('Invalid Waffo subscription period');
    base.subscriptionId = d.orderId;
    base.subscriptionInfo = {
      subscriptionId: d.orderId,
      currency: 'usd',
      interval: billing,
      intervalCount: 1,
      currentPeriodStart: start,
      currentPeriodEnd: end,
      status,
      ...(status === SubscriptionStatus.PENDING_CANCEL ||
      status === SubscriptionStatus.CANCELED
        ? {
            canceledAt: date(d.canceledAt) || date(event.timestamp),
            canceledEndAt: end,
          }
        : {}),
    };
    base.subscriptionResult = eventResult;

    const initial = event.eventType === 'subscription.activated';
    if (
      initial ||
      event.eventType === 'subscription.renewed' ||
      event.eventType === 'subscription.recovered'
    ) {
      const response = await this.query<{
        order: { payments: Charge[] } | null;
      }>(
        `query ($id: String!) { order: subscriptionOrder(id: $id) {
          payments { id status amount periodNumber createdAt snapshotAmountDetails { currency subtotal total } }
        } }`,
        { id: d.orderId }
      );
      const charges = (response.order?.payments || []).filter(
        (p) => p.status === 'succeeded'
      );
      const periodCharges =
        d.periodNumber && d.periodNumber > 0
          ? charges.filter((p) => p.periodNumber === d.periodNumber)
          : [];
      const eventTime = date(event.timestamp)!.getTime();
      const matched = periodCharges.length
        ? periodCharges
        : charges.filter(
            (p) =>
              (!p.periodNumber || !d.periodNumber) &&
              Math.abs(
                (date(p.createdAt)?.getTime() ?? Infinity) - eventTime
              ) <=
                5 * 60_000
          );
      if (matched.length !== 1)
        throw new Error(
          'Waffo subscription charge is not uniquely visible yet'
        );
      const [charge] = matched;
      const amount = cents(charge.amount);
      if (amount !== cents(charge.snapshotAmountDetails?.total))
        throw new Error('Waffo subscription charge differs from its total');
      paid(
        charge.id,
        amount,
        cents(charge.snapshotAmountDetails?.subtotal),
        charge.snapshotAmountDetails?.currency || '',
        date(charge.createdAt) || date(event.timestamp)!
      );
      base.subscriptionInfo.amount = base.paymentInfo!.amount;
      if (!initial)
        base.paymentInfo!.subscriptionCycleType = SubscriptionCycleType.RENEWAL;
      return {
        eventType: initial
          ? PaymentEventType.CHECKOUT_SUCCESS
          : PaymentEventType.PAYMENT_SUCCESS,
        eventResult,
        paymentSession: base,
      };
    }

    return {
      eventType:
        status === SubscriptionStatus.CANCELED
          ? PaymentEventType.SUBSCRIBE_CANCELED
          : PaymentEventType.SUBSCRIBE_UPDATED,
      eventResult,
      paymentSession: base,
    };
  }

  async cancelSubscription({
    subscriptionId,
  }: {
    subscriptionId: string;
  }): Promise<PaymentSession> {
    const result = await this.client.orders.cancelSubscription({
      orderId: subscriptionId,
    });
    if (result.status !== 'canceled' && result.status !== 'canceling')
      throw new Error('Waffo cancellation not confirmed');
    const status =
      result.status === 'canceling'
        ? SubscriptionStatus.PENDING_CANCEL
        : SubscriptionStatus.CANCELED;
    return this.readSubscription(subscriptionId, status);
  }

  async resumeSubscription({
    subscriptionId,
    customerId,
  }: {
    subscriptionId: string;
    customerId?: string;
  }): Promise<PaymentSession> {
    if (!customerId)
      throw new Error('Waffo subscription customer is unavailable');
    const { token } = await this.client.auth.issueSessionToken({
      storeId: this.configs.storeId,
      buyerIdentity: customerId,
    });
    const result = await this.client
      .customer(token)
      .reactivateSubscription({ orderId: subscriptionId });
    if (result.status !== 'active')
      throw new Error('Waffo subscription reactivation not confirmed');
    return this.readSubscription(subscriptionId, SubscriptionStatus.ACTIVE);
  }

  async getPaymentBilling({ customerId }: { customerId: string }) {
    const { portalUrl } = await this.client.auth.createCustomerPortalLink({
      storeId: this.configs.storeId,
      buyerIdentity: customerId,
    });
    const url = new URL(portalUrl);
    if (
      url.origin !== 'https://pancake.waffo.ai' ||
      url.username ||
      url.password
    )
      throw new Error('Invalid Waffo billing URL');
    return { billingUrl: url.href };
  }

  private async readSubscription(
    subscriptionId: string,
    status: SubscriptionStatus
  ): Promise<PaymentSession> {
    const result = await this.query<{
      order: {
        currentPeriodStart?: string;
        currentPeriodEnd?: string;
        canceledAt?: string;
      } | null;
    }>(
      'query ($id: String!) { order: subscriptionOrder(id: $id) { currentPeriodStart currentPeriodEnd canceledAt } }',
      { id: subscriptionId }
    );
    const start = date(result.order?.currentPeriodStart);
    const end = date(result.order?.currentPeriodEnd);
    if (!start || !end)
      throw new Error('Waffo subscription period unavailable');
    return {
      provider: this.name,
      subscriptionId,
      subscriptionInfo: {
        subscriptionId,
        status,
        currentPeriodStart: start,
        currentPeriodEnd: end,
        canceledAt: date(result.order?.canceledAt),
        canceledEndAt:
          status === SubscriptionStatus.PENDING_CANCEL ? end : undefined,
      },
    };
  }
}
