import Stripe from 'stripe';

import {
  checkoutForStripeEvent,
  observeStripeCheckout,
} from './stripe-order-observation';
import {
  CheckoutSession,
  PaymentBilling,
  PaymentEventType,
  PaymentInterval,
  PaymentInvoice,
  PaymentStatus,
  PaymentType,
  SubscriptionCycleType,
  SubscriptionInfo,
  SubscriptionStatus,
  type PaymentConfigs,
  type PaymentEvent,
  type PaymentOrder,
  type PaymentProvider,
  type PaymentSession,
} from './types';

/**
 * Stripe payment provider configs
 * @docs https://stripe.com/docs
 */
export interface StripeConfigs extends PaymentConfigs {
  secretKey: string;
  publishableKey: string;
  signingSecret?: string;
  apiVersion?: string;
  allowedPaymentMethods?: string[];
  allowPromotionCodes?: boolean;
  managedPaymentsTaxCode?: string;
}

// The pinned Stripe SDK predates the Managed Payments Checkout parameter.
type StripeCheckoutParams = Stripe.Checkout.SessionCreateParams & {
  managed_payments?: { enabled: boolean };
};

/**
 * Stripe payment provider implementation
 * @website https://stripe.com/
 */
export class StripeProvider implements PaymentProvider {
  readonly name = 'stripe';
  configs: StripeConfigs;

  private client: Stripe;

  observeOrder(sessionId: string, linkedIntentId?: string) {
    return observeStripeCheckout(this.client, sessionId, linkedIntentId);
  }

  /** Explicit, ownership-checked recovery only; default payment snapshots still strip secrets. */
  async recoverCheckout(sessionId: string) {
    const session = await this.client.checkout.sessions.retrieve(
      sessionId,
      {},
      { timeout: 8000, maxNetworkRetries: 0 }
    );
    return {
      status: session.status,
      paymentStatus: session.payment_status,
      clientSecret: session.client_secret,
      url: session.url,
    };
  }

  checkoutForOrderEvent(
    event: Stripe.Event,
    resolveOrderSession?: (orderNo: string) => Promise<string | undefined>
  ) {
    return checkoutForStripeEvent(this.client, event, resolveOrderSession);
  }

  constructor(configs: StripeConfigs) {
    this.configs = configs;
    this.client = new Stripe(configs.secretKey, {
      httpClient: Stripe.createFetchHttpClient(),
    });
  }

  async createPayment({
    order,
  }: {
    order: PaymentOrder;
  }): Promise<CheckoutSession> {
    try {
      // check payment price
      if (!order.price) {
        throw new Error('price is required');
      }

      const currency = order.price.currency.toLowerCase();
      const managedPaymentsTaxCode =
        this.configs.managedPaymentsTaxCode?.trim();
      // Managed Payments chooses the payment methods. Keep dedicated routes
      // such as prepaid Alipay on standard Stripe Checkout.
      const needsStandardCheckout =
        Boolean(order.fixedCheckout) ||
        order.paymentMethodTypes?.some((method) => method !== 'card') ||
        (currency === 'cny' && order.type === PaymentType.ONE_TIME);
      const taxCode = needsStandardCheckout
        ? undefined
        : managedPaymentsTaxCode;
      if (taxCode && !/^txcd_\d{8}$/.test(taxCode)) {
        throw new Error('Invalid Stripe Managed Payments product tax code');
      }

      // create payment with dynamic product

      // build price data
      const priceData: Stripe.Checkout.SessionCreateParams.LineItem.PriceData =
        {
          currency: order.price.currency,
          unit_amount: order.price.amount, // unit: cents
          product_data: {
            name: order.description || '',
            ...(taxCode ? { tax_code: taxCode } : {}),
          },
        };

      if (order.type === PaymentType.SUBSCRIPTION) {
        // create subscription payment

        // check payment plan
        if (!order.plan) {
          throw new Error('plan is required');
        }

        // build recurring data
        priceData.recurring = {
          interval: order.plan
            .interval as Stripe.Checkout.SessionCreateParams.LineItem.PriceData.Recurring.Interval,
        };
      } else {
        // create one-time payment
      }

      // set or create customer
      let customerId = '';
      if (order.customer?.email && !order.fixedCheckout) {
        const customers = await this.client.customers.list({
          email: order.customer.email,
          limit: 1,
        });

        if (customers.data.length > 0) {
          customerId = customers.data[0].id;
        } else {
          const customer = await this.client.customers.create({
            email: order.customer.email,
            name: order.customer.name,
            metadata: order.customer.metadata,
          });
          customerId = customer.id;
        }
      }

      // create payment session params
      const sessionParams: StripeCheckoutParams = {
        mode:
          order.type === PaymentType.SUBSCRIPTION ? 'subscription' : 'payment',
        line_items: [
          {
            price_data: priceData,
            quantity: 1,
          },
        ],
      };

      // The success URL may be a callback endpoint; the cancel URL retains the UI locale.
      if (
        [order.successUrl, order.cancelUrl].some(
          (url) =>
            url &&
            /^\/es(?:\/|$)/.test(
              new URL(url, 'https://checkout.invalid').pathname
            )
        )
      ) {
        sessionParams.locale = 'es';
      }

      if (managedPaymentsTaxCode) {
        sessionParams.managed_payments = { enabled: Boolean(taxCode) };
      }

      if (!taxCode && order.paymentMethodTypes?.length) {
        sessionParams.payment_method_types =
          order.paymentMethodTypes as Stripe.Checkout.SessionCreateParams.PaymentMethodType[];
        if (order.paymentMethodTypes.includes('alipay')) {
          sessionParams.payment_method_options = { alipay: {} };
        }
      }

      // pre-set promotion code
      if (order.welcomeOffer) {
        const offer = order.welcomeOffer;
        if (
          Date.now() >= offer.expiresAt ||
          !Number.isSafeInteger(offer.amountOff) ||
          offer.amountOff <= 0 ||
          offer.amountOff >= order.price.amount
        )
          throw new Error(
            'Offer expired or invalid. Refresh checkout to review the current price.'
          );
        let coupon: Stripe.Coupon;
        try {
          coupon = await this.client.coupons.retrieve(offer.couponId);
        } catch (error) {
          if ((error as { code?: string }).code !== 'resource_missing')
            throw error;
          coupon = await this.client.coupons.create(
            {
              id: offer.couponId,
              name: offer.name || '24-hour membership offer · first payment',
              amount_off: offer.amountOff,
              currency: order.price.currency,
              duration: 'once',
              redeem_by: Math.floor(offer.expiresAt / 1000),
            },
            { idempotencyKey: offer.couponId }
          );
        }
        if (
          !coupon.valid ||
          coupon.duration !== 'once' ||
          coupon.amount_off !== offer.amountOff ||
          coupon.currency !== order.price.currency ||
          coupon.redeem_by !== Math.floor(offer.expiresAt / 1000)
        )
          throw new Error('Offer configuration mismatch');
        if (Date.now() >= offer.expiresAt)
          throw new Error('Offer expired. Refresh checkout.');
        sessionParams.discounts = [{ coupon: coupon.id }];
        // Stripe requires at least 30 minutes; reserve an opened checkout for 31.
        sessionParams.expires_at = Math.floor(Date.now() / 1000) + 31 * 60;
      } else if (order.discount && order.discount.code) {
        sessionParams.discounts = [
          {
            promotion_code: order.discount.code,
          },
        ];
      }

      // allow user input promotion code
      if (
        this.configs.allowPromotionCodes &&
        !sessionParams.discounts &&
        !order.fixedCheckout
      ) {
        sessionParams.allow_promotion_codes = true;
      }

      // If currency is CNY, enable WeChat Pay and Alipay (only for one-time payments)
      // Note: WeChat Pay and Alipay through Stripe only supports one-time payments, not subscriptions
      if (
        !taxCode &&
        !sessionParams.payment_method_types &&
        currency === 'cny' &&
        order.type === PaymentType.ONE_TIME
      ) {
        // Enable WeChat Pay and Alipay for CNY one-time payments
        sessionParams.payment_method_types = [];
        sessionParams.payment_method_options = {};

        // get allowed payment methods
        const allowedPaymentMethods = this.configs.allowedPaymentMethods || [];

        if (allowedPaymentMethods.includes('card')) {
          sessionParams.payment_method_types.push('card');
        }
        if (allowedPaymentMethods.includes('wechat_pay')) {
          sessionParams.payment_method_types.push('wechat_pay');
          sessionParams.payment_method_options.wechat_pay = {
            client: 'web',
          };
        }
        if (allowedPaymentMethods.includes('alipay')) {
          sessionParams.payment_method_types.push('alipay');
          sessionParams.payment_method_options.alipay = {};
        }

        if (allowedPaymentMethods.length === 0) {
          // not set allowed payment methods, use default payment methods
          sessionParams.payment_method_types = ['card'];
        }
      }

      if (
        !taxCode &&
        order.type === PaymentType.ONE_TIME &&
        !order.fixedCheckout
      ) {
        sessionParams.invoice_creation = {
          enabled: true,
        };
      }

      if (customerId) {
        sessionParams.customer = customerId;
      }

      if (order.metadata) {
        sessionParams.metadata = order.metadata;
        if (order.type === PaymentType.SUBSCRIPTION) {
          sessionParams.subscription_data = { metadata: order.metadata };
        } else {
          sessionParams.payment_intent_data = { metadata: order.metadata };
        }
      }

      if (order.checkoutUi === 'embedded') {
        if (!this.configs.publishableKey || !order.successUrl) {
          throw new Error('Embedded checkout is not configured');
        }
        sessionParams.ui_mode = 'embedded';
        sessionParams.return_url = order.successUrl;
        // Return through the same verified callback for cards and redirect methods.
        sessionParams.redirect_on_completion = 'always';
      } else {
        if (order.successUrl) sessionParams.success_url = order.successUrl;
        if (order.cancelUrl) sessionParams.cancel_url = order.cancelUrl;
      }

      // Local storefront amounts are reference estimates. Standard USD
      // Checkout must retain the USD contract despite dashboard auto-FX.
      if (currency === 'usd' && !taxCode) {
        sessionParams.adaptive_pricing = { enabled: false };
      }
      if (order.fixedCheckout) {
        sessionParams.expires_at = order.fixedCheckout.expiresAt;
        sessionParams.customer_email = order.customer?.email;
        sessionParams.adaptive_pricing = { enabled: false };
      }
      const session = await this.client.checkout.sessions.create(
        sessionParams,
        order.fixedCheckout
          ? { idempotencyKey: order.fixedCheckout.idempotencyKey }
          : undefined
      );
      if (
        !session.id ||
        (order.checkoutUi === 'embedded'
          ? !session.client_secret
          : !session.url)
      ) {
        throw new Error('create payment failed');
      }

      return {
        provider: this.name,
        checkoutParams: sessionParams,
        checkoutInfo: {
          sessionId: session.id,
          checkoutUrl: session.url || '',
          ...(order.checkoutUi === 'embedded'
            ? { clientSecret: session.client_secret! }
            : {}),
        },
        checkoutResult: session,
        metadata: order.metadata || {},
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get payment session by session id
   */
  async getPaymentSession({
    sessionId,
  }: {
    sessionId: string;
  }): Promise<PaymentSession> {
    try {
      if (!sessionId) {
        throw new Error('sessionId is required');
      }

      const session = await this.client.checkout.sessions.retrieve(sessionId);

      return await this.buildPaymentSessionFromCheckoutSession(session);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get payment event from webhook notification
   */
  async getPaymentEvent({ req }: { req: Request }): Promise<PaymentEvent> {
    try {
      const rawBody = await req.text();
      const signature = req.headers.get('stripe-signature') as string;

      if (!rawBody || !signature) {
        throw new Error('Invalid webhook request');
      }

      if (!this.configs.signingSecret) {
        throw new Error('Signing Secret not configured');
      }

      // Cloudflare's SubtleCrypto provider verifies webhook signatures asynchronously.
      const event = await this.client.webhooks.constructEventAsync(
        rawBody,
        signature,
        this.configs.signingSecret
      );

      let paymentSession: PaymentSession | undefined = undefined;

      const eventType = this.mapStripeEventType(event.type);

      if (
        eventType === PaymentEventType.CHECKOUT_SUCCESS ||
        eventType === PaymentEventType.CHECKOUT_FAILED
      ) {
        paymentSession = await this.buildPaymentSessionFromCheckoutSession(
          event.data.object as Stripe.Response<Stripe.Checkout.Session>,
          eventType === PaymentEventType.CHECKOUT_FAILED
            ? PaymentStatus.FAILED
            : undefined
        );
      } else if (eventType === PaymentEventType.PAYMENT_SUCCESS) {
        const eventObject = event.data.object;
        let invoiceId: string | undefined;
        if (event.type === 'invoice_payment.paid') {
          const invoiceRef = (eventObject as Stripe.InvoicePayment).invoice;
          invoiceId =
            typeof invoiceRef === 'string' ? invoiceRef : invoiceRef?.id;
        } else {
          invoiceId = (eventObject as Stripe.Invoice).id;
        }
        if (!invoiceId) {
          throw new Error(
            `Stripe event ${event.id} does not reference an invoice`
          );
        }
        const invoice = await this.client.invoices.retrieve(invoiceId, {
          expand: ['payments'],
        });
        paymentSession = await this.buildPaymentSessionFromInvoice(invoice);
      } else if (eventType === PaymentEventType.PAYMENT_FAILED) {
        const sourceInvoice = event.data.object as Stripe.Invoice;
        if (!sourceInvoice.id) {
          throw new Error(
            `Stripe event ${event.id} does not reference an invoice`
          );
        }
        const invoice = await this.client.invoices.retrieve(sourceInvoice.id, {
          expand: ['payments'],
        });
        paymentSession = await this.buildPaymentSessionFromInvoice(
          invoice,
          PaymentStatus.FAILED
        );
      } else if (eventType === PaymentEventType.PAYMENT_REFUNDED) {
        paymentSession = await this.buildPaymentSessionFromCharge(
          event.data.object as Stripe.Response<Stripe.Charge>
        );
      } else if (
        eventType === PaymentEventType.PAYMENT_DISPUTED ||
        eventType === PaymentEventType.PAYMENT_DISPUTE_CLOSED
      ) {
        const dispute = event.data.object as Stripe.Response<Stripe.Dispute>;
        const chargeId =
          typeof dispute.charge === 'string'
            ? dispute.charge
            : dispute.charge.id;
        const charge = await this.client.charges.retrieve(chargeId);
        paymentSession = await this.buildPaymentSessionFromCharge(charge);
      } else if (eventType === PaymentEventType.SUBSCRIBE_UPDATED) {
        paymentSession = await this.buildPaymentSessionFromSubscription(
          event.data.object as Stripe.Response<Stripe.Subscription>
        );
      } else if (eventType === PaymentEventType.SUBSCRIBE_CANCELED) {
        paymentSession = await this.buildPaymentSessionFromSubscription(
          event.data.object as Stripe.Response<Stripe.Subscription>
        );
      }

      return {
        eventType: eventType,
        eventResult: event,
        paymentSession: paymentSession,
      };
    } catch (error) {
      throw error;
    }
  }

  async getPaymentInvoice({
    invoiceId,
  }: {
    invoiceId: string;
  }): Promise<PaymentInvoice> {
    try {
      const invoice = await this.client.invoices.retrieve(invoiceId);
      if (!invoice.id) {
        throw new Error('Invoice not found');
      }

      return {
        invoiceId: invoice.id,
        invoiceUrl: invoice.hosted_invoice_url || undefined,
        amount: invoice.amount_paid,
        currency: invoice.currency,
      };
    } catch (error) {
      throw error;
    }
  }

  async getPaymentBilling({
    customerId,
    returnUrl,
  }: {
    customerId: string;
    returnUrl?: string;
  }): Promise<PaymentBilling> {
    try {
      const billing = await this.client.billingPortal.sessions.create({
        customer: customerId,
        return_url: returnUrl,
      });

      if (!billing.url) {
        throw new Error('get billing url failed');
      }

      return {
        billingUrl: billing.url,
      };
    } catch (error) {
      throw error;
    }
  }

  async cancelSubscription({
    subscriptionId,
  }: {
    subscriptionId: string;
  }): Promise<PaymentSession> {
    try {
      if (!subscriptionId) {
        throw new Error('subscriptionId is required');
      }

      const subscription = await this.client.subscriptions.update(
        subscriptionId,
        { cancel_at_period_end: true }
      );

      if (!subscription.cancel_at_period_end) {
        throw new Error('Cancel subscription failed');
      }

      return await this.buildPaymentSessionFromSubscription(subscription);
    } catch (error) {
      throw error;
    }
  }

  async resumeSubscription({
    subscriptionId,
  }: {
    subscriptionId: string;
  }): Promise<PaymentSession> {
    if (!subscriptionId) throw new Error('subscriptionId is required');

    const subscription = await this.client.subscriptions.update(
      subscriptionId,
      { cancel_at_period_end: false }
    );
    return this.buildPaymentSessionFromSubscription(subscription);
  }

  private mapStripeEventType(eventType: string): PaymentEventType {
    switch (eventType) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        return PaymentEventType.CHECKOUT_SUCCESS;
      case 'checkout.session.async_payment_failed':
      case 'checkout.session.expired':
        return PaymentEventType.CHECKOUT_FAILED;
      case 'invoice.payment_succeeded':
      case 'invoice.paid':
      case 'invoice_payment.paid':
        return PaymentEventType.PAYMENT_SUCCESS;
      case 'invoice.payment_failed':
        return PaymentEventType.PAYMENT_FAILED;
      case 'customer.subscription.updated':
        return PaymentEventType.SUBSCRIBE_UPDATED;
      case 'customer.subscription.deleted':
        return PaymentEventType.SUBSCRIBE_CANCELED;
      case 'charge.refunded':
        return PaymentEventType.PAYMENT_REFUNDED;
      case 'charge.dispute.created':
        return PaymentEventType.PAYMENT_DISPUTED;
      case 'charge.dispute.closed':
        return PaymentEventType.PAYMENT_DISPUTE_CLOSED;
      default:
        return PaymentEventType.UNKNOWN;
    }
  }

  private mapStripeStatus(
    session: Stripe.Response<Stripe.Checkout.Session>
  ): PaymentStatus {
    switch (session.status) {
      case 'complete':
        // session complete, check payment status
        switch (session.payment_status) {
          case 'paid':
            // payment success
            return PaymentStatus.SUCCESS;
          case 'unpaid':
            // payment failed
            return PaymentStatus.PROCESSING;
          case 'no_payment_required':
            // means payment not required, should be success
            return PaymentStatus.SUCCESS;
          default:
            throw new Error(
              `Unknown Stripe payment status: ${session.payment_status}`
            );
        }
      case 'expired':
        // payment canceled
        return PaymentStatus.CANCELED;
      case 'open':
        return PaymentStatus.PROCESSING;
      default:
        throw new Error(`Unknown Stripe status: ${session.status}`);
    }
  }

  // build payment session from checkout session
  private async buildPaymentSessionFromCheckoutSession(
    session: Stripe.Response<Stripe.Checkout.Session>,
    paymentStatus = this.mapStripeStatus(session)
  ): Promise<PaymentSession> {
    let subscription: Stripe.Response<Stripe.Subscription> | undefined =
      undefined;
    let billingUrl = '';

    if (session.subscription) {
      subscription = await this.client.subscriptions.retrieve(
        session.subscription as string
      );
    }

    const result: PaymentSession = {
      provider: this.name,
      paymentStatus,
      paymentInfo: {
        transactionId: session.id,
        discountCode: session.discounts?.find(
          (discount) => discount.promotion_code
        )?.promotion_code as string,
        discountAmount: session.total_details?.amount_discount || 0,
        discountCurrency: session.currency || '',
        paymentAmount: session.amount_total || 0,
        paymentCurrency: session.currency || '',
        paymentEmail:
          session.customer_email ||
          session.customer_details?.email ||
          undefined,
        paymentUserName: session.customer_details?.name || '',
        paymentUserId: session.customer
          ? (session.customer as string)
          : undefined,
        paidAt: session.created ? new Date(session.created * 1000) : undefined,
        invoiceId: session.invoice ? (session.invoice as string) : undefined,
        invoiceUrl: '',
        paymentIntentId: session.payment_intent
          ? (session.payment_intent as string)
          : undefined,
      },
      paymentResult: { ...session, client_secret: undefined },
      metadata: session.metadata,
    };

    if (subscription) {
      result.subscriptionId = subscription.id;
      result.subscriptionInfo = await this.buildSubscriptionInfo(subscription);
      result.subscriptionResult = subscription;
    }

    return result;
  }

  // build payment session from invoice
  private async buildPaymentSessionFromInvoice(
    invoice: Stripe.Response<Stripe.Invoice>,
    paymentStatus: PaymentStatus = PaymentStatus.SUCCESS
  ): Promise<PaymentSession> {
    let subscription: Stripe.Response<Stripe.Subscription> | undefined =
      undefined;
    let billingUrl = '';

    if (invoice.lines.data.length > 0) {
      const data = invoice.lines.data[0];
      let subscriptionId = '';

      // get subscription id from invoice line data
      if (data.subscription) {
        subscriptionId = data.subscription as string;
      } else if (
        data.parent &&
        data.parent.subscription_item_details &&
        data.parent.subscription_item_details.subscription
      ) {
        subscriptionId = data.parent.subscription_item_details
          .subscription as string;
      }

      if (subscriptionId) {
        subscription = await this.client.subscriptions.retrieve(subscriptionId);
      }
    }

    const invoicePayment = invoice.payments?.data.find(
      (item) => item.status === 'paid' || item.is_default
    );
    const paymentIntent = invoicePayment?.payment.payment_intent;
    const charge = invoicePayment?.payment.charge;

    const result: PaymentSession = {
      provider: this.name,

      paymentStatus,
      paymentInfo: {
        transactionId: invoice.id,
        discountCode: '',
        discountAmount:
          invoice.total_discount_amounts &&
          invoice.total_discount_amounts.length > 0
            ? invoice.total_discount_amounts[0].amount
            : 0,
        discountCurrency: invoice.currency || '',
        paymentAmount: invoice.amount_paid,
        paymentCurrency: invoice.currency,
        paymentEmail: invoice.customer_email || '',
        paymentUserName: invoice.customer_name || '',
        paymentUserId: invoice.customer
          ? (invoice.customer as string)
          : undefined,
        paidAt: invoice.created ? new Date(invoice.created * 1000) : undefined,
        invoiceId: invoice.id,
        invoiceUrl: invoice.hosted_invoice_url || '',
        paymentIntentId: paymentIntent
          ? typeof paymentIntent === 'string'
            ? paymentIntent
            : paymentIntent.id
          : undefined,
        chargeId: charge
          ? typeof charge === 'string'
            ? charge
            : charge.id
          : undefined,
        subscriptionCycleType:
          invoice.billing_reason === 'subscription_create'
            ? SubscriptionCycleType.CREATE
            : invoice.billing_reason === 'subscription_cycle'
              ? SubscriptionCycleType.RENEWAL
              : undefined,
      },
      paymentResult: invoice,
      metadata: invoice.metadata,
    };

    if (subscription) {
      result.subscriptionId = subscription.id;
      result.subscriptionInfo = await this.buildSubscriptionInfo(subscription);
      result.subscriptionResult = subscription;
    }

    return result;
  }

  private async buildPaymentSessionFromCharge(
    charge: Stripe.Response<Stripe.Charge>
  ): Promise<PaymentSession> {
    return {
      provider: this.name,
      paymentInfo: {
        transactionId: charge.id,
        paymentAmount: charge.amount_refunded || charge.amount,
        paymentCurrency: charge.currency,
        paymentEmail: charge.billing_details.email || undefined,
        paymentUserName: charge.billing_details.name || undefined,
        paymentUserId: charge.customer
          ? (charge.customer as string)
          : undefined,
        paymentIntentId: charge.payment_intent
          ? typeof charge.payment_intent === 'string'
            ? charge.payment_intent
            : charge.payment_intent.id
          : undefined,
        chargeId: charge.id,
      },
      paymentResult: charge,
    };
  }

  // build payment session from invoice
  private async buildPaymentSessionFromSubscription(
    subscription: Stripe.Response<Stripe.Subscription>
  ): Promise<PaymentSession> {
    const result: PaymentSession = {
      provider: this.name,
    };

    if (subscription) {
      result.subscriptionId = subscription.id;
      result.subscriptionInfo = await this.buildSubscriptionInfo(subscription);
      result.subscriptionResult = subscription;
    }

    return result;
  }

  // build subscription info from subscription
  private async buildSubscriptionInfo(
    subscription: Stripe.Response<Stripe.Subscription>
  ): Promise<SubscriptionInfo> {
    // subscription data
    const data = subscription.items.data[0];

    const subscriptionInfo: SubscriptionInfo = {
      subscriptionId: subscription.id,
      productId: data.price.product as string,
      planId: data.price.id,
      description: '',
      amount: data.price.unit_amount || 0,
      currency: data.price.currency,
      currentPeriodStart: new Date(data.current_period_start * 1000),
      currentPeriodEnd: new Date(data.current_period_end * 1000),
      interval: data.plan.interval as PaymentInterval,
      intervalCount: data.plan.interval_count || 1,
      metadata: subscription.metadata,
    };

    if (subscription.status === 'active') {
      if (subscription.cancel_at_period_end || subscription.cancel_at) {
        subscriptionInfo.status = SubscriptionStatus.PENDING_CANCEL;
        // cancel apply at
        subscriptionInfo.canceledAt = subscription.canceled_at
          ? new Date(subscription.canceled_at * 1000)
          : new Date();
        // cancel end date
        subscriptionInfo.canceledEndAt = new Date(
          (subscription.cancel_at || data.current_period_end) * 1000
        );
        subscriptionInfo.canceledReason =
          subscription.cancellation_details?.comment || '';
        subscriptionInfo.canceledReasonType =
          subscription.cancellation_details?.feedback || '';
      } else {
        subscriptionInfo.status = SubscriptionStatus.ACTIVE;
      }
    } else if (subscription.status === 'trialing') {
      subscriptionInfo.status = SubscriptionStatus.TRIALING;
    } else if (subscription.status === 'past_due') {
      subscriptionInfo.status = SubscriptionStatus.PAST_DUE;
    } else if (subscription.status === 'unpaid') {
      subscriptionInfo.status = SubscriptionStatus.UNPAID;
    } else if (subscription.status === 'incomplete') {
      subscriptionInfo.status = SubscriptionStatus.INCOMPLETE;
    } else if (subscription.status === 'incomplete_expired') {
      subscriptionInfo.status = SubscriptionStatus.INCOMPLETE_EXPIRED;
    } else if (subscription.status === 'paused') {
      subscriptionInfo.status = SubscriptionStatus.PAUSED;
    } else if (subscription.status === 'canceled') {
      // subscription canceled
      subscriptionInfo.status = SubscriptionStatus.CANCELED;
      subscriptionInfo.canceledAt = new Date(
        (subscription.canceled_at || 0) * 1000
      );
      subscriptionInfo.canceledReason =
        subscription.cancellation_details?.comment || '';
      subscriptionInfo.canceledReasonType =
        subscription.cancellation_details?.feedback || '';
    } else {
      throw new Error(
        `Unknown Stripe subscription status: ${subscription.status}`
      );
    }

    return subscriptionInfo;
  }
}

/**
 * Create Stripe provider with configs
 */
export function createStripeProvider(configs: StripeConfigs): StripeProvider {
  return new StripeProvider(configs);
}
