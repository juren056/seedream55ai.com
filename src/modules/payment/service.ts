import { and, count, desc, eq, gt, inArray, isNull, or } from 'drizzle-orm';

import {
  recordConversion,
  recordOrderConversion,
  recordVerifiedPaymentResult,
} from '@/core/conversion/events';
import { freeCreditsBlocked } from '@/core/credit-geo';
import { db } from '@/core/db';
import { configuredD1Binding } from '@/core/db/d1';
import { safelyReconcileBusinessNotices } from '@/core/notifications/reconcile';
import {
  AlipayProvider,
  CreemProvider,
  PaymentManager,
  StripeProvider,
  WaffoProvider,
  WechatPayProvider,
} from '@/core/payment';
import { STRIPE_ORDER_OBSERVATION_EVENTS } from '@/core/payment/stripe-order-observation';
import {
  PaymentEventType,
  PaymentStatus,
  PaymentType,
  SubscriptionCycleType,
  type CheckoutSession,
  type PaymentEvent,
  type PaymentOrder,
} from '@/core/payment/types';
import {
  credit,
  order,
  paymentEvent,
  referral,
  subscription,
  user,
} from '@/config/db/schema';
import { getPricingProduct } from '@/config/pricing';
import { getAllConfigs } from '@/modules/config/service';
import { grantAnnualFirstTranche } from '@/modules/credits/annual';
import {
  calculateCreditExpirationTime,
  CreditTransactionScene,
  grant,
  restoreOrderDisputeCredits,
  revokeByOrder,
} from '@/modules/credits/service';
import { fulfillAnnualD1, refundAnnualD1 } from '@/modules/payment/annual-d1';
import { notifyPaidOrder } from '@/modules/payment/notifications';
import {
  claimSeedreamPackImpression,
  openSeedreamPackCheckout,
  refundSeedreamImagePack,
  seedreamPackStatus,
  settleSeedreamPackCheckout,
  updateSeedreamPackDispute,
} from '@/modules/payment/seedream-image-pack';
import { fulfillWaffoD1 } from '@/modules/payment/waffo-d1';
import {
  addCalendarMonths,
  findByProviderSubscriptionId,
  findBySubscriptionNo,
  isPrepaidSubscriptionId,
  PREPAID_SUBSCRIPTION_PREFIX,
  SubscriptionStatus,
  updateBySubscriptionNo,
  type NewSubscription,
  type UpdateSubscription,
} from '@/modules/subscriptions/service';
import {
  annualTrancheNo,
  isMonthlyTrancheAnnual,
} from '@/lib/annual-credit-policy';
import { isProduction } from '@/lib/env';
import { getSnowId, getUniSeq, getUuid } from '@/lib/hash';
import { isStripeCheckoutReady } from '@/lib/payment-readiness';
import {
  isSeedreamImagePackEnabled,
  SEEDREAM_IMAGE_PACK,
  type SeedreamImagePackStatus,
} from '@/lib/seedream-image-pack';
import { readWaffoConfig } from '@/lib/waffo-config';

import {
  findStripeOrderSession,
  syncStripeOrderBySession,
} from './order-observation';

// --- Order types ---

enum OrderStatus {
  PENDING = 'pending',
  CREATED = 'created',
  PAID = 'paid',
  FAILED = 'failed',
  REFUNDED = 'refunded',
  PARTIALLY_REFUNDED = 'partially_refunded',
  DISPUTED = 'disputed',
}

export async function rewardPendingReferralAfterFirstPurchase(params: {
  tx: any;
  userId: string;
  userEmail: string;
  orderNo: string;
  paidAmount: number;
}) {
  if (!Number.isFinite(params.paidAmount) || params.paidAmount <= 0) return;

  const [pending] = await params.tx
    .select()
    .from(referral)
    .where(
      and(
        eq(referral.referredUserId, params.userId),
        eq(referral.status, 'pending')
      )
    )
    .limit(1);
  if (!pending) return;

  // The current checkout is already marked paid inside this transaction. A
  // count other than one means this is not the friend's first real purchase.
  const [paidOrders] = await params.tx
    .select({ total: count() })
    .from(order)
    .where(
      and(
        eq(order.userId, params.userId),
        eq(order.status, OrderStatus.PAID),
        or(
          gt(order.paymentAmount, 0),
          and(isNull(order.paymentAmount), gt(order.amount, 0))
        ),
        isNull(order.deletedAt)
      )
    );
  if (Number(paidOrders?.total || 0) !== 1) return;

  if (pending.sourceHash) {
    const [sourceRewards] = await params.tx
      .select({ total: count() })
      .from(referral)
      .where(
        and(
          eq(referral.sourceHash, pending.sourceHash),
          eq(referral.status, 'rewarded')
        )
      );
    if (Number(sourceRewards?.total || 0) >= 2) {
      await params.tx
        .update(referral)
        .set({ status: 'ineligible' })
        .where(
          and(eq(referral.id, pending.id), eq(referral.status, 'pending'))
        );
      return;
    }
  }

  // Promotion ineligibility must never roll back a paid order's fulfillment.
  const referrerBlocked = await freeCreditsBlocked(
    pending.referrerId,
    params.tx
  );
  const referredBlocked = await freeCreditsBlocked(
    pending.referredUserId,
    params.tx
  );
  if (referrerBlocked && referredBlocked) {
    await params.tx
      .update(referral)
      .set({ status: 'ineligible' })
      .where(eq(referral.id, pending.id));
    return;
  }

  // Claim the pending referral before granting. The entire payment transaction
  // rolls back if either credit grant fails, so callbacks remain idempotent.
  const [claimed] = await params.tx
    .update(referral)
    .set({ status: 'rewarded', rewardedAt: new Date() })
    .where(and(eq(referral.id, pending.id), eq(referral.status, 'pending')))
    .returning();
  if (!claimed) return;

  const [referrer] = await params.tx
    .select({ email: user.email })
    .from(user)
    .where(eq(user.id, claimed.referrerId))
    .limit(1);
  const expiresAt = new Date(Date.now() + 365 * 86_400_000);
  const metadata = JSON.stringify({
    referralId: claimed.id,
    qualifyingOrderNo: params.orderNo,
  });
  if (!referrerBlocked)
    await grant({
      userId: claimed.referrerId,
      userEmail: referrer?.email || '',
      credits: claimed.rewardCredits,
      transactionNo: `referral:${claimed.id}:referrer`,
      scene: CreditTransactionScene.REWARD,
      description: 'Referral reward after friend first purchase',
      expiresAt,
      metadata,
      tx: params.tx,
    });
  if (!referredBlocked)
    await grant({
      userId: claimed.referredUserId,
      userEmail: params.userEmail,
      credits: claimed.rewardCredits,
      transactionNo: `referral:${claimed.id}:referred`,
      scene: CreditTransactionScene.REWARD,
      description: 'Referral welcome reward after first purchase',
      expiresAt,
      metadata,
      tx: params.tx,
    });
}

// --- Payment Manager ---

let manager: PaymentManager | null = null;
let managerConfigHash = '';

export async function getPaymentManager(): Promise<PaymentManager> {
  const configs = await getAllConfigs();
  const c = (key: string) => configs[key] || '';

  // Rebuild manager if provider configs changed
  const hash = JSON.stringify([
    c('stripe_secret_key') || c('stripe_api_key'),
    c('stripe_publishable_key'),
    c('stripe_signing_secret') || c('stripe_webhook_secret'),
    c('stripe_managed_payments_tax_code'),
    c('stripe_enabled'),
    c('creem_enabled'),
    c('creem_api_key'),
    c('alipay_app_id'),
    c('wechat_mch_id'),
    c('default_payment_provider'),
    ...[
      'merchant_id',
      'store_id',
      'private_key',
      'environment',
      'product_ids_mapping',
    ].map((key) => c(`waffo_${key}`)),
  ]);
  if (manager && hash === managerConfigHash) return manager;

  manager = new PaymentManager();
  managerConfigHash = hash;

  const stripeKey = c('stripe_secret_key') || c('stripe_api_key');
  if (stripeKey) {
    const isDefault =
      !c('default_payment_provider') ||
      c('default_payment_provider') === 'stripe';
    manager.addProvider(
      new StripeProvider({
        secretKey: stripeKey,
        publishableKey: c('stripe_publishable_key'),
        signingSecret:
          c('stripe_signing_secret') || c('stripe_webhook_secret') || undefined,
        managedPaymentsTaxCode: c('stripe_managed_payments_tax_code'),
        allowPromotionCodes: true,
        allowedPaymentMethods: ['card', 'wechat_pay', 'alipay'],
      }),
      isDefault
    );
  }

  if (c('creem_enabled') === 'true' && c('creem_api_key')) {
    const isDefault = c('default_payment_provider') === 'creem';
    manager.addProvider(
      new CreemProvider({
        apiKey: c('creem_api_key'),
        signingSecret: c('creem_signing_secret') || undefined,
        environment:
          c('creem_environment') === 'production' ? 'production' : 'sandbox',
      }),
      isDefault
    );
  }

  if (c('alipay_app_id') && c('alipay_private_key')) {
    const isDefault = c('default_payment_provider') === 'alipay';
    manager.addProvider(
      new AlipayProvider({
        appId: c('alipay_app_id'),
        privateKey: c('alipay_private_key'),
        alipayPublicKey: c('alipay_public_key'),
        notifyUrl: c('alipay_notify_url') || undefined,
      }),
      isDefault
    );
  }

  if (c('wechat_mch_id') && c('wechat_private_key')) {
    const isDefault = c('default_payment_provider') === 'wechat';
    manager.addProvider(
      new WechatPayProvider({
        appId: c('wechat_app_id'),
        mchId: c('wechat_mch_id'),
        apiV3Key: c('wechat_api_v3_key'),
        privateKey: c('wechat_private_key'),
        serialNo: c('wechat_serial_no'),
        notifyUrl: c('wechat_notify_url') || undefined,
        platformCert: c('wechat_platform_cert') || undefined,
      }),
      isDefault
    );
  }

  // Keep callbacks and account billing working when new Waffo sales are paused.
  const waffo = readWaffoConfig(configs);
  if (waffo) {
    try {
      manager.addProvider(new WaffoProvider(waffo));
    } catch {
      console.error('Waffo merchant key could not be loaded');
    }
  }

  return manager;
}

// --- Checkout ---

export async function getSeedreamImagePack(
  userId: string,
  taskId?: string
): Promise<SeedreamImagePackStatus> {
  if (!configuredD1Binding())
    return {
      eligible: false,
      available: false,
      remainingPurchases: 0,
      checkoutPending: false,
      imagesRemaining: 0,
    };
  const [configs, status] = await Promise.all([
    getAllConfigs(),
    seedreamPackStatus(userId, taskId),
  ]);
  const available =
    isSeedreamImagePackEnabled(configs) && isStripeCheckoutReady(configs);
  return { ...status, available };
}

export async function createSeedreamImagePackCheckout(params: {
  userId: string;
  email: string;
  returnPath: string;
}) {
  const status = await getSeedreamImagePack(params.userId);
  if (!status.available || !status.eligible || !status.remainingPurchases)
    return { checkoutUrl: null };
  const configs = await getAllConfigs();
  const stripe = (await getPaymentManager()).getProvider('stripe');
  if (!stripe) return { checkoutUrl: null };
  return openSeedreamPackCheckout({
    ...params,
    appUrl: configs.app_url,
    provider: stripe,
    syncPayment: (session) => handleCheckoutSession(session, 'stripe'),
  });
}

export async function showSeedreamImagePack(userId: string, taskId: string) {
  const status = await getSeedreamImagePack(userId, taskId);
  const shown =
    status.available &&
    Boolean(status.autoOffer) &&
    status.remainingPurchases > 0 &&
    (await claimSeedreamPackImpression(userId, taskId));
  return { ...status, shown };
}

export async function createCheckout(params: {
  userId: string;
  userEmail?: string;
  paymentOrder: PaymentOrder;
  provider?: string;
  productName?: string;
  planName?: string;
  credits?: number;
  creditsValidDays?: number;
}): Promise<CheckoutSession> {
  const {
    userId,
    userEmail,
    paymentOrder,
    provider,
    productName,
    planName,
    credits,
    creditsValidDays,
  } = params;
  const pm = await getPaymentManager();
  const orderNo = getUniSeq('ORD');
  const configs = await getAllConfigs();
  const appUrl = configs.app_url || 'http://localhost:3000';

  // Resolve provider-specific product ID (e.g. Creem product_ids_mapping)
  const resolvedProvider = provider || pm.getDefaultProvider()?.name;
  if (resolvedProvider === 'waffo') {
    const waffo = readWaffoConfig(configs);
    if (
      configs.waffo_enabled !== 'true' ||
      !waffo?.products[paymentOrder.productId || ''] ||
      (isProduction && waffo.environment !== 'prod')
    )
      throw new Error('Waffo checkout is not available');
  }
  let resolvedProductId = paymentOrder.productId;
  if (resolvedProvider === 'creem' && paymentOrder.productId) {
    const mapping = configs.creem_product_ids_mapping;
    if (mapping) {
      try {
        const map = JSON.parse(mapping) as Record<string, string>;
        if (map[paymentOrder.productId]) {
          resolvedProductId = map[paymentOrder.productId];
        }
      } catch {
        // invalid JSON — fall through with original productId
      }
    }
  }

  const finalSuccessUrl =
    paymentOrder.successUrl || `${appUrl}/settings/billing?success=1`;
  const callbackSuccessUrl = `${appUrl}/api/payment/callback?order_no=${orderNo}&redirect=${encodeURIComponent(finalSuccessUrl)}`;

  const session = await pm.createPayment({
    order: {
      ...paymentOrder,
      customer:
        resolvedProvider === 'waffo'
          ? { ...paymentOrder.customer, id: userId }
          : paymentOrder.customer,
      metadata: {
        ...(paymentOrder.metadata || {}),
        order_no: orderNo,
        user_id: userId,
        product_id: paymentOrder.productId || '',
      },
      productId: resolvedProductId,
      orderNo,
      successUrl: callbackSuccessUrl,
      cancelUrl:
        paymentOrder.cancelUrl || `${appUrl}/settings/billing?canceled=1`,
    },
    provider,
  });

  await db()
    .insert(order)
    .values({
      id: getUuid(),
      orderNo,
      userId,
      userEmail: userEmail || '',
      status: OrderStatus.CREATED,
      amount: paymentOrder.price?.amount || 0,
      currency: paymentOrder.price?.currency || 'usd',
      productId: paymentOrder.productId || '',
      productName: productName || null,
      planName: planName || null,
      creditsAmount: credits ?? null,
      creditsValidDays: creditsValidDays ?? null,
      paymentType: paymentOrder.type || 'one-time',
      paymentInterval: paymentOrder.plan?.interval || 'one-time',
      paymentProvider: session.provider,
      paymentSessionId: session.checkoutInfo.sessionId,
      ...(session.provider === 'waffo'
        ? { paymentProductId: session.checkoutResult.productId }
        : {}),
      checkoutInfo: JSON.stringify({
        ...session.checkoutInfo,
        checkoutUrl:
          session.provider === 'waffo'
            ? undefined
            : session.checkoutInfo.checkoutUrl,
        clientSecret: undefined,
      }),
      checkoutResult: JSON.stringify(
        session.provider === 'stripe'
          ? { ...session.checkoutResult, client_secret: undefined }
          : session.checkoutResult
      ),
      checkoutUrl:
        session.provider === 'waffo' ? '' : session.checkoutInfo.checkoutUrl,
      description: paymentOrder.description || '',
    });

  await recordConversion({
    id: `checkout:${session.checkoutInfo.sessionId}`,
    userId,
    kind: 'checkout',
    reference: orderNo,
    detail: {
      provider: session.provider,
      product: paymentOrder.productId || '',
    },
  });
  return session;
}

// --- Payment callback (return_url) ---

export async function handlePaymentCallback(orderNo: string) {
  // Find the order
  const [existingOrder] = await db()
    .select()
    .from(order)
    .where(eq(order.orderNo, orderNo))
    .limit(1);

  if (!existingOrder) return;
  if (
    existingOrder.status === OrderStatus.PAID ||
    existingOrder.paymentProvider === 'waffo'
  )
    return;

  // Query the payment provider for latest status
  const pm = await getPaymentManager();
  const provider = pm.getProvider(existingOrder.paymentProvider);
  if (!provider) return;

  const session = await provider.getPaymentSession({
    sessionId: existingOrder.paymentSessionId || existingOrder.orderNo,
  });

  // Reuse the same atomic success handler as the webhook so that
  // subscriptions are created and credits granted on synchronous return too.
  // This is important in environments where webhooks aren't reachable (e.g. localhost).
  await handleCheckoutSession(session, existingOrder.paymentProvider);
}

// --- Webhook handling ---

export async function handleWebhook(params: {
  req: Request;
  provider: string;
}): Promise<PaymentEvent> {
  const pm = await getPaymentManager();
  const event = await pm.getPaymentEvent({
    req: params.req,
    provider: params.provider,
  });
  const providerEventId = event.eventResult?.id as string | undefined;
  if (providerEventId) {
    const shouldProcess = await claimPaymentEvent({
      id: providerEventId,
      provider: params.provider,
      eventType: event.eventType,
      payload: JSON.stringify(event.eventResult),
    });
    if (!shouldProcess) return event;
  }

  const session = event.paymentSession;
  const eventType = event.eventType;

  try {
    if (
      params.provider === 'stripe' &&
      STRIPE_ORDER_OBSERVATION_EVENTS.includes(event.eventResult?.type)
    ) {
      const stripe = pm.getProvider('stripe');
      if (!(stripe instanceof StripeProvider))
        throw new Error('Stripe provider unavailable');
      const sessionId = await stripe.checkoutForOrderEvent(
        event.eventResult,
        findStripeOrderSession
      );
      if (sessionId)
        await syncStripeOrderBySession(
          sessionId,
          stripe,
          event.eventResult.type.startsWith('payment_intent.')
            ? event.eventResult.data.object.id
            : session?.paymentInfo?.paymentIntentId
        );
      if (sessionId)
        await recordVerifiedPaymentResult(sessionId, event.eventResult);
      // Initial failed attempts remain retryable. Renewal failure handling below
      // still updates subscription state; no new fulfillment path is introduced.
      if (eventType !== PaymentEventType.PAYMENT_FAILED) {
        // Preserve the dedicated offer's reservation-release behavior.
        if (
          eventType === PaymentEventType.CHECKOUT_FAILED &&
          session?.metadata?.product_id === SEEDREAM_IMAGE_PACK.id
        )
          await handleCheckoutSession(session, params.provider);
        if (providerEventId)
          await finishPaymentEvent(providerEventId, 'processed');
        return event;
      }
    }
    if (session) {
      if (
        eventType === PaymentEventType.CHECKOUT_SUCCESS ||
        eventType === PaymentEventType.CHECKOUT_FAILED
      ) {
        await handleCheckoutSession(session, params.provider);
      } else if (eventType === PaymentEventType.PAYMENT_SUCCESS) {
        if (
          session.paymentInfo?.subscriptionCycleType ===
          SubscriptionCycleType.RENEWAL
        ) {
          await handleSubscriptionRenewal(session, params.provider);
          if (params.provider === 'waffo')
            await handleSubscriptionUpdated(session, params.provider);
        } else if (
          session.paymentInfo?.subscriptionCycleType ===
          SubscriptionCycleType.CREATE
        ) {
          await attachInitialInvoicePayment(session, params.provider);
        } else {
          await handleCheckoutSession(session, params.provider);
        }
      } else if (eventType === PaymentEventType.PAYMENT_FAILED) {
        await handleSubscriptionPaymentFailed(session, params.provider);
      } else if (eventType === PaymentEventType.PAYMENT_REFUNDED) {
        await handlePaymentRefunded(session, params.provider);
      } else if (eventType === PaymentEventType.PAYMENT_DISPUTED) {
        await handlePaymentDisputed(session, params.provider);
      } else if (eventType === PaymentEventType.PAYMENT_DISPUTE_CLOSED) {
        await handlePaymentDisputeClosed(
          session,
          event.eventResult,
          params.provider
        );
      } else if (eventType === PaymentEventType.SUBSCRIBE_UPDATED) {
        await handleSubscriptionUpdated(session, params.provider);
      } else if (eventType === PaymentEventType.SUBSCRIBE_CANCELED) {
        await handleSubscriptionCanceled(session, params.provider);
      }
    }
    if (providerEventId) await finishPaymentEvent(providerEventId, 'processed');
  } catch (error) {
    if (providerEventId) {
      await finishPaymentEvent(
        providerEventId,
        'failed',
        error instanceof Error ? error.message : 'Unknown payment event error'
      );
    }
    throw error;
  }

  return event;
}

async function claimPaymentEvent(params: {
  id: string;
  provider: string;
  eventType: string;
  payload: string;
}) {
  const [existing] = await db()
    .select()
    .from(paymentEvent)
    .where(eq(paymentEvent.id, params.id))
    .limit(1);

  if (existing?.status === 'processed') return false;
  if (existing?.status === 'processing') {
    const age = Date.now() - new Date(existing.updatedAt).getTime();
    if (age < 10 * 60 * 1000) return false;
  }

  if (existing) {
    await db()
      .update(paymentEvent)
      .set({ status: 'processing', error: null, payload: params.payload })
      .where(eq(paymentEvent.id, params.id));
    return true;
  }

  try {
    await db().insert(paymentEvent).values({
      id: params.id,
      provider: params.provider,
      eventType: params.eventType,
      status: 'processing',
      payload: params.payload,
    });
    return true;
  } catch (error) {
    if (params.provider === 'waffo') {
      const [duplicate] = await db()
        .select({ id: paymentEvent.id })
        .from(paymentEvent)
        .where(eq(paymentEvent.id, params.id))
        .limit(1);
      if (!duplicate) throw error;
    }
    return false;
  }
}

async function finishPaymentEvent(
  id: string,
  status: 'processed' | 'failed',
  error?: string
) {
  await db()
    .update(paymentEvent)
    .set({ status, error: error || null })
    .where(eq(paymentEvent.id, id));
}

// --- Checkout status: update order and fulfill paid purchases ---

async function handleCheckoutSession(session: any, provider: string) {
  await handleCheckoutSessionBusiness(session, provider);
  const result = session.paymentResult || {};
  const id =
    result.id || result.object?.id || result.out_trade_no || result.outTradeNo;
  if (typeof id === 'string') await recordOrderConversion(id);
}

async function handleCheckoutSessionBusiness(session: any, provider: string) {
  // Different providers expose the session identifier under different keys.
  // We try the common shapes; for Alipay the natural key is out_trade_no
  // (which equals our orderNo and the value we stored in paymentSessionId).
  const result = session.paymentResult || {};
  const sessionId: string =
    result.id ||
    result.object?.id ||
    result.out_trade_no ||
    result.outTradeNo ||
    '';
  const waffoOrderNo =
    provider === 'waffo' ? session.metadata?.orderNo : undefined;
  if (!sessionId && !waffoOrderNo) return;

  // Find order by session ID
  const [existingOrder] = await db()
    .select()
    .from(order)
    .where(
      and(
        waffoOrderNo
          ? eq(order.orderNo, waffoOrderNo)
          : eq(order.paymentSessionId, sessionId),
        eq(order.paymentProvider, provider),
        isNull(order.deletedAt)
      )
    )
    .limit(1);

  if (!existingOrder) {
    if (provider === 'waffo')
      throw new Error('Waffo local order is not visible yet');
    return;
  }
  if (existingOrder.productId === SEEDREAM_IMAGE_PACK.id) {
    if (
      provider !== 'stripe' ||
      session.metadata?.product_id !== SEEDREAM_IMAGE_PACK.id
    )
      throw new Error('Image pack payment metadata does not match the order');
    const recorded = await settleSeedreamPackCheckout(session);
    if (recorded) {
      await safelyReconcileBusinessNotices(existingOrder.userId);
      await notifyPaidOrder({
        orderNo: existingOrder.orderNo,
        userId: existingOrder.userId,
        userEmail: existingOrder.userEmail,
        productName: SEEDREAM_IMAGE_PACK.name,
        creditsAmount: null,
        kind: 'pack',
        provider,
        paymentInfo: session.paymentInfo,
      });
    }
    return;
  }
  if (
    provider === 'waffo' &&
    (existingOrder.userId !== session.metadata?.buyerIdentity ||
      existingOrder.productId !== session.metadata?.sku ||
      (existingOrder.amount !== session.paymentInfo?.amount &&
        existingOrder.amount !== session.paymentInfo?.paymentAmount) ||
      existingOrder.currency.toLowerCase() !==
        session.paymentInfo?.paymentCurrency ||
      (existingOrder.paymentType === PaymentType.SUBSCRIPTION) !==
        !!session.subscriptionInfo ||
      (session.subscriptionInfo &&
        existingOrder.paymentInterval !== session.subscriptionInfo.interval))
  )
    throw new Error('Waffo payment does not match the original order');

  const monthlyTranches = isMonthlyTrancheAnnual(existingOrder.productId);
  const atomic =
    (monthlyTranches || provider === 'waffo') &&
    session.paymentStatus === PaymentStatus.SUCCESS &&
    [OrderStatus.CREATED, OrderStatus.PENDING, OrderStatus.PAID].includes(
      existingOrder.status as OrderStatus
    ) &&
    (monthlyTranches
      ? await fulfillAnnualD1({ source: existingOrder, session, provider })
      : await fulfillWaffoD1(existingOrder, session));
  if (atomic) {
    await db().transaction((tx: any) =>
      rewardPendingReferralAfterFirstPurchase({
        tx,
        userId: existingOrder.userId,
        userEmail: existingOrder.userEmail || '',
        orderNo: existingOrder.orderNo,
        paidAmount: Number(
          session.paymentInfo?.paymentAmount ?? existingOrder.amount ?? 0
        ),
      })
    );
    if (atomic.recorded) {
      await notifyPaidOrder({
        orderNo: atomic.orderNo,
        userId: existingOrder.userId,
        userEmail: existingOrder.userEmail,
        productName: existingOrder.productName || '',
        creditsAmount: existingOrder.creditsAmount,
        monthlyCredits: monthlyTranches,
        kind: session.subscriptionId ? 'subscription' : 'pack',
        provider,
        paymentInfo: session.paymentInfo,
      });
    }
    return;
  }

  // Idempotency: skip if already paid
  if (existingOrder.status === OrderStatus.PAID) return;
  if (
    existingOrder.status !== OrderStatus.CREATED &&
    existingOrder.status !== OrderStatus.PENDING
  )
    return;

  const paymentInfo = session.paymentInfo;
  const subscriptionInfo = session.subscriptionInfo;
  const catalogProduct = getPricingProduct(existingOrder.productId || '');
  const prepaidMembership =
    catalogProduct?.membership?.renewalMode === 'prepaid'
      ? catalogProduct.membership
      : null;

  if (session.paymentStatus === PaymentStatus.SUCCESS) {
    // Prepare order update
    const orderUpdate: Record<string, any> = {
      status: OrderStatus.PAID,
      paymentResult: JSON.stringify(session.paymentResult),
      paymentAmount: paymentInfo?.paymentAmount || null,
      paymentCurrency: paymentInfo?.paymentCurrency || null,
      paymentEmail: paymentInfo?.paymentEmail || null,
      paidAt: paymentInfo?.paidAt || new Date(),
      transactionId: paymentInfo?.transactionId || null,
      invoiceId: paymentInfo?.invoiceId || null,
      invoiceUrl: paymentInfo?.invoiceUrl || null,
      paymentIntentId: paymentInfo?.paymentIntentId || null,
      chargeId: paymentInfo?.chargeId || null,
      paymentUserName: paymentInfo?.paymentUserName || null,
      paymentUserId: paymentInfo?.paymentUserId || null,
      discountCode: paymentInfo?.discountCode || null,
      discountAmount: paymentInfo?.discountAmount || null,
    };

    // Atomically update order + create subscription + grant credits
    const recorded = await db().transaction(async (tx: any) => {
      // Claim the order inside the transaction. The callback and webhook can
      // arrive concurrently; only one is allowed to create benefits.
      const [claimed] = await tx
        .update(order)
        .set({ status: OrderStatus.PAID })
        .where(
          and(
            eq(order.id, existingOrder.id),
            inArray(order.status, [OrderStatus.CREATED, OrderStatus.PENDING])
          )
        )
        .returning({ id: order.id });
      if (!claimed) return false;

      let benefitPeriodEnd = subscriptionInfo?.currentPeriodEnd;

      // 1. Create an auto-renewing provider subscription if applicable.
      if (subscriptionInfo && session.subscriptionId) {
        const subNo = getSnowId();
        const newSub: any = {
          id: getUuid(),
          subscriptionNo: subNo,
          userId: existingOrder.userId,
          userEmail:
            existingOrder.userEmail || existingOrder.paymentEmail || '',
          status: subscriptionInfo.status || SubscriptionStatus.ACTIVE,
          // Provider subscriptions use their real provider subscription ID.
          paymentProvider: provider,
          subscriptionId: session.subscriptionId,
          subscriptionResult: JSON.stringify(session.subscriptionResult),
          productId: existingOrder.productId,
          description: subscriptionInfo.description || 'Subscription Created',
          amount: subscriptionInfo.amount,
          currency: subscriptionInfo.currency,
          interval: subscriptionInfo.interval,
          intervalCount: subscriptionInfo.intervalCount,
          trialPeriodDays: subscriptionInfo.trialPeriodDays,
          currentPeriodStart: subscriptionInfo.currentPeriodStart,
          currentPeriodEnd: subscriptionInfo.currentPeriodEnd,
          billingUrl: subscriptionInfo.billingUrl,
          planName: existingOrder.planName || existingOrder.productName,
          productName: existingOrder.productName,
          creditsAmount: existingOrder.creditsAmount,
          creditsValidDays: existingOrder.creditsValidDays,
          paymentProductId: existingOrder.paymentProductId,
          paymentUserId: paymentInfo?.paymentUserId,
        };
        await tx.insert(subscription).values(newSub);
        orderUpdate.subscriptionNo = subNo;
        orderUpdate.subscriptionId = session.subscriptionId;
        orderUpdate.subscriptionResult = JSON.stringify(
          session.subscriptionResult
        );
      } else if (prepaidMembership) {
        // Alipay can't be used with Stripe Checkout subscription mode. A
        // prepaid membership therefore creates an internal, fixed-term
        // entitlement after the one-time payment succeeds.
        const periodStart = paymentInfo?.paidAt || new Date();
        const periodEnd = addCalendarMonths(
          periodStart,
          prepaidMembership.durationMonths || 1
        );
        const subNo = getSnowId();
        const prepaidSubscriptionId = `${PREPAID_SUBSCRIPTION_PREFIX}${existingOrder.orderNo}`;
        const prepaidResult = {
          kind: 'prepaid',
          orderNo: existingOrder.orderNo,
          paymentSessionId: existingOrder.paymentSessionId,
        };

        await tx.insert(subscription).values({
          id: getUuid(),
          subscriptionNo: subNo,
          userId: existingOrder.userId,
          userEmail:
            existingOrder.userEmail || existingOrder.paymentEmail || '',
          status: SubscriptionStatus.ACTIVE,
          paymentProvider: provider,
          subscriptionId: prepaidSubscriptionId,
          subscriptionResult: JSON.stringify(prepaidResult),
          productId: existingOrder.productId,
          description: `${existingOrder.planName || existingOrder.productName || 'Membership'} prepaid membership`,
          amount: existingOrder.amount,
          currency: existingOrder.currency,
          interval: catalogProduct?.plan?.interval || 'month',
          intervalCount: catalogProduct?.plan?.intervalCount || 1,
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          planName: existingOrder.planName || existingOrder.productName,
          productName: existingOrder.productName,
          creditsAmount: existingOrder.creditsAmount,
          creditsValidDays: existingOrder.creditsValidDays,
          paymentProductId: existingOrder.paymentProductId,
          paymentUserId: paymentInfo?.paymentUserId,
        });

        orderUpdate.subscriptionNo = subNo;
        orderUpdate.subscriptionId = prepaidSubscriptionId;
        orderUpdate.subscriptionResult = JSON.stringify(prepaidResult);
        benefitPeriodEnd = periodEnd;
      }

      // 2. Grant credits if applicable
      if (isMonthlyTrancheAnnual(existingOrder.productId)) {
        if (
          !orderUpdate.subscriptionNo ||
          !subscriptionInfo?.currentPeriodStart ||
          !subscriptionInfo?.currentPeriodEnd ||
          !existingOrder.creditsAmount
        )
          throw new Error(
            'Annual payment is missing its verified subscription period'
          );
        await grantAnnualFirstTranche({
          userId: existingOrder.userId,
          userEmail: existingOrder.userEmail || '',
          orderNo: existingOrder.orderNo,
          subscriptionNo: orderUpdate.subscriptionNo,
          periodStart: subscriptionInfo.currentPeriodStart,
          periodEnd: subscriptionInfo.currentPeriodEnd,
          monthlyCredits: existingOrder.creditsAmount,
          tx,
        });
      } else if (
        existingOrder.creditsAmount &&
        existingOrder.creditsAmount > 0
      ) {
        const credits = existingOrder.creditsAmount;
        const expiresAt = calculateCreditExpirationTime({
          creditsValidDays: existingOrder.creditsValidDays || 0,
          currentPeriodEnd: benefitPeriodEnd,
        });

        await grant({
          userId: existingOrder.userId,
          userEmail: existingOrder.userEmail || '',
          orderNo: existingOrder.orderNo,
          subscriptionNo: orderUpdate.subscriptionNo || '',
          transactionNo: getSnowId(),
          scene: orderUpdate.subscriptionNo ? 'subscription' : 'payment',
          credits,
          description: 'Grant credit',
          expiresAt,
          tx,
        });
      }

      // 3. Reward a pending referral only after the friend's first paid order.
      await rewardPendingReferralAfterFirstPurchase({
        tx,
        userId: existingOrder.userId,
        userEmail: existingOrder.userEmail || paymentInfo?.paymentEmail || '',
        orderNo: existingOrder.orderNo,
        paidAmount: Number(
          paymentInfo?.paymentAmount ?? existingOrder.amount ?? 0
        ),
      });

      // 4. Update order
      await tx
        .update(order)
        .set(orderUpdate)
        .where(eq(order.id, existingOrder.id));
      return true;
    });
    if (recorded) {
      await safelyReconcileBusinessNotices(existingOrder.userId);
      await notifyPaidOrder({
        orderNo: existingOrder.orderNo,
        userId: existingOrder.userId,
        userEmail: existingOrder.userEmail,
        productName: existingOrder.productName || '',
        creditsAmount: existingOrder.creditsAmount,
        monthlyCredits: isMonthlyTrancheAnnual(existingOrder.productId),
        kind: orderUpdate.subscriptionNo ? 'subscription' : 'pack',
        provider,
        paymentInfo,
      });
    }
  } else if (
    session.paymentStatus === PaymentStatus.FAILED ||
    session.paymentStatus === PaymentStatus.CANCELED
  ) {
    await db()
      .update(order)
      .set({
        status: OrderStatus.FAILED,
        paymentResult: JSON.stringify(session.paymentResult),
      })
      .where(
        and(
          eq(order.id, existingOrder.id),
          inArray(order.status, [OrderStatus.CREATED, OrderStatus.PENDING])
        )
      );
  }
}

// --- Subscription Renewal ---

export async function handleSubscriptionRenewal(
  session: any,
  provider: string
) {
  if (!session.subscriptionId || !session.subscriptionInfo) return;

  const existingSub = await findByProviderSubscriptionId({
    provider,
    subscriptionId: session.subscriptionId,
  });
  if (!existingSub || !existingSub.amount || !existingSub.currency) {
    if (provider === 'waffo')
      throw new Error('Waffo initial subscription is not visible yet');
    return;
  }

  const subscriptionInfo = session.subscriptionInfo;
  if (
    !subscriptionInfo.currentPeriodStart ||
    !subscriptionInfo.currentPeriodEnd
  )
    return;

  if (session.paymentStatus !== PaymentStatus.SUCCESS) return;

  const paymentInfo = session.paymentInfo;
  if (
    provider === 'waffo' &&
    (existingSub.userId !== session.metadata?.buyerIdentity ||
      existingSub.productId !== session.metadata?.sku ||
      (existingSub.amount !== paymentInfo?.amount &&
        existingSub.amount !== paymentInfo?.paymentAmount) ||
      existingSub.currency.toLowerCase() !== paymentInfo?.paymentCurrency ||
      existingSub.interval !== subscriptionInfo.interval)
  )
    throw new Error('Waffo renewal does not match the subscription');
  const annual = await fulfillAnnualD1({
    source: existingSub,
    session,
    provider,
    renewal: true,
  });
  const atomic =
    annual ||
    (provider === 'waffo' &&
      (await fulfillWaffoD1(existingSub, session, true)));
  if (atomic) {
    await recordOrderConversion('', atomic.orderNo);
    if (atomic.recorded) {
      await notifyPaidOrder({
        orderNo: atomic.orderNo,
        userId: existingSub.userId,
        userEmail: existingSub.userEmail,
        productName: existingSub.productName || '',
        creditsAmount: existingSub.creditsAmount,
        monthlyCredits: !!annual,
        kind: 'renewal',
        provider,
        paymentInfo,
      });
    }
    return;
  }

  // Idempotency: drop duplicate renewals for the same provider transaction.
  if (paymentInfo?.transactionId) {
    const [dup] = await db()
      .select({ id: order.id })
      .from(order)
      .where(
        and(
          eq(order.transactionId, paymentInfo.transactionId),
          eq(order.paymentProvider, provider)
        )
      )
      .limit(1);
    if (dup) return;
  }

  const renewalOrderNo =
    provider === 'waffo' ? `WFR-${paymentInfo!.transactionId}` : getSnowId();

  await db().transaction(async (tx: any) => {
    // 1. Update subscription period
    await tx
      .update(subscription)
      .set({
        currentPeriodStart: subscriptionInfo.currentPeriodStart,
        currentPeriodEnd: subscriptionInfo.currentPeriodEnd,
      })
      .where(eq(subscription.subscriptionNo, existingSub.subscriptionNo));

    // 2. Create renewal order
    await tx.insert(order).values({
      id: getUuid(),
      orderNo: renewalOrderNo,
      userId: existingSub.userId,
      userEmail: existingSub.userEmail || '',
      status: OrderStatus.PAID,
      amount: existingSub.amount,
      currency: existingSub.currency,
      productId: existingSub.productId || '',
      paymentType: 'renew',
      paymentInterval: existingSub.interval || '',
      paymentProvider: provider,
      checkoutInfo: '',
      description: 'Subscription Renewal',
      productName: existingSub.productName || '',
      planName: existingSub.planName || '',
      creditsAmount: existingSub.creditsAmount,
      creditsValidDays: existingSub.creditsValidDays,
      paymentProductId: existingSub.paymentProductId || '',
      paymentResult: JSON.stringify(session.paymentResult),
      paymentAmount: paymentInfo?.paymentAmount,
      paymentCurrency: paymentInfo?.paymentCurrency,
      paymentEmail: paymentInfo?.paymentEmail,
      paidAt: paymentInfo?.paidAt || new Date(),
      invoiceId: paymentInfo?.invoiceId,
      invoiceUrl: paymentInfo?.invoiceUrl,
      paymentIntentId: paymentInfo?.paymentIntentId,
      chargeId: paymentInfo?.chargeId,
      subscriptionNo: existingSub.subscriptionNo,
      subscriptionId: session.subscriptionId,
      transactionId: paymentInfo?.transactionId,
      paymentUserName: paymentInfo?.paymentUserName,
      paymentUserId: paymentInfo?.paymentUserId,
    });

    // 3. Grant credits for renewal
    if (isMonthlyTrancheAnnual(existingSub.productId)) {
      if (!existingSub.creditsAmount)
        throw new Error('Annual renewal is missing its monthly grant snapshot');
      await grantAnnualFirstTranche({
        userId: existingSub.userId,
        userEmail: existingSub.userEmail || '',
        orderNo: renewalOrderNo,
        subscriptionNo: existingSub.subscriptionNo,
        periodStart: subscriptionInfo.currentPeriodStart,
        periodEnd: subscriptionInfo.currentPeriodEnd,
        monthlyCredits: existingSub.creditsAmount,
        scene: 'renewal',
        tx,
      });
    } else if (existingSub.creditsAmount && existingSub.creditsAmount > 0) {
      const credits = existingSub.creditsAmount;
      const expiresAt = calculateCreditExpirationTime({
        creditsValidDays: existingSub.creditsValidDays || 0,
        currentPeriodEnd: subscriptionInfo.currentPeriodEnd,
      });

      await grant({
        userId: existingSub.userId,
        userEmail: existingSub.userEmail || '',
        orderNo: renewalOrderNo,
        subscriptionNo: existingSub.subscriptionNo,
        transactionNo: getSnowId(),
        scene: 'renewal',
        credits,
        description: 'Grant credit',
        expiresAt,
        tx,
      });
    }
  });
  await recordOrderConversion('', renewalOrderNo);
  await notifyPaidOrder({
    orderNo: renewalOrderNo,
    userId: existingSub.userId,
    userEmail: existingSub.userEmail,
    productName: existingSub.productName || '',
    creditsAmount: existingSub.creditsAmount,
    monthlyCredits: isMonthlyTrancheAnnual(existingSub.productId),
    kind: 'renewal',
    provider,
    paymentInfo,
  });
}

// --- Renewal failure / refund / dispute ---

async function handleSubscriptionPaymentFailed(session: any, provider: string) {
  if (!session.subscriptionId) return;
  const existingSub = await findByProviderSubscriptionId({
    provider,
    subscriptionId: session.subscriptionId,
  });
  if (!existingSub) return;

  await updateBySubscriptionNo(existingSub.subscriptionNo, {
    status: SubscriptionStatus.PAST_DUE,
  });
}

async function attachInitialInvoicePayment(session: any, provider: string) {
  const metadata = session.subscriptionInfo?.metadata || session.metadata || {};
  let existingOrder: typeof order.$inferSelect | undefined;

  if (metadata.order_no) {
    [existingOrder] = await db()
      .select()
      .from(order)
      .where(eq(order.orderNo, metadata.order_no))
      .limit(1);
  }
  if (!existingOrder && session.subscriptionId) {
    [existingOrder] = await db()
      .select()
      .from(order)
      .where(
        and(
          eq(order.paymentProvider, provider),
          eq(order.subscriptionId, session.subscriptionId)
        )
      )
      .limit(1);
  }
  if (!existingOrder) return;

  await db()
    .update(order)
    .set({
      invoiceId: session.paymentInfo?.invoiceId,
      invoiceUrl: session.paymentInfo?.invoiceUrl,
      paymentIntentId: session.paymentInfo?.paymentIntentId,
      chargeId: session.paymentInfo?.chargeId,
    })
    .where(eq(order.id, existingOrder.id));
}

async function findOrderForAdjustment(session: any, provider?: string) {
  const invoiceId = session.paymentInfo?.invoiceId;
  const paymentIntentId = session.paymentInfo?.paymentIntentId;
  if (!invoiceId && !paymentIntentId) return null;
  const [result] = await db()
    .select()
    .from(order)
    .where(
      and(
        or(
          invoiceId ? eq(order.invoiceId, invoiceId) : undefined,
          paymentIntentId
            ? eq(order.paymentIntentId, paymentIntentId)
            : undefined
        ),
        provider ? eq(order.paymentProvider, provider) : undefined,
        isNull(order.deletedAt)
      )
    )
    .orderBy(desc(order.createdAt))
    .limit(1);
  return result || null;
}

async function adjustmentAffectsCurrentAnnualPeriod(
  source: typeof order.$inferSelect
) {
  if (!isMonthlyTrancheAnnual(source.productId)) return true;
  if (!source.subscriptionNo) return false;
  const sub = await findBySubscriptionNo(source.subscriptionNo);
  if (!sub?.currentPeriodStart) return false;
  const [funding] = await db()
    .select({ orderNo: credit.orderNo })
    .from(credit)
    .where(
      eq(
        credit.transactionNo,
        annualTrancheNo(sub.subscriptionNo, sub.currentPeriodStart, 0)
      )
    )
    .limit(1);
  return funding?.orderNo === source.orderNo;
}

async function handlePaymentRefunded(session: any, providerName: string) {
  const existingOrder = await findOrderForAdjustment(session, providerName);
  if (!existingOrder) {
    if (providerName === 'waffo')
      throw new Error('Waffo original payment is not visible yet');
    return;
  }

  const charge = session.paymentResult || {};
  if (existingOrder.productId === SEEDREAM_IMAGE_PACK.id) {
    await refundSeedreamImagePack(existingOrder.orderNo, charge);
    return;
  }
  const paidAmount = Math.max(
    1,
    charge.amount || existingOrder.paymentAmount || 1
  );
  const refundedAmount = Math.max(0, charge.amount_refunded || 0);
  let previouslyRefunded = 0;
  try {
    const previousResult = existingOrder.paymentResult
      ? JSON.parse(existingOrder.paymentResult)
      : null;
    previouslyRefunded = Math.max(0, previousResult?.amount_refunded || 0);
  } catch {
    // The first refund replaces the checkout/invoice payload with a charge.
  }
  const newlyRefunded = Math.max(0, refundedAmount - previouslyRefunded);
  const fullyRefunded =
    charge.refunded === true || refundedAmount >= paidAmount;
  const creditsToRevoke = Math.ceil(
    (existingOrder.creditsAmount || 0) * Math.min(1, newlyRefunded / paidAmount)
  );

  const annualRefund = await refundAnnualD1(
    existingOrder,
    charge,
    providerName === 'waffo'
  );
  if (!annualRefund && creditsToRevoke > 0) {
    await revokeByOrder({
      orderNo: existingOrder.orderNo,
      credits: creditsToRevoke,
      scene: 'refund',
      description: fullyRefunded
        ? 'Payment refunded'
        : 'Payment partially refunded',
    });
  }

  if (!annualRefund)
    await db()
      .update(order)
      .set({
        status: fullyRefunded
          ? OrderStatus.REFUNDED
          : OrderStatus.PARTIALLY_REFUNDED,
        paymentResult: JSON.stringify(charge),
      })
      .where(eq(order.id, existingOrder.id));

  // A full refund must also stop the next renewal. The already-refunded
  // credits were revoked above, while account data remains accessible.
  if (fullyRefunded && existingOrder.subscriptionNo) {
    if (!(await adjustmentAffectsCurrentAnnualPeriod(existingOrder))) return;
    const sub = await findBySubscriptionNo(existingOrder.subscriptionNo);
    if (sub && isPrepaidSubscriptionId(sub.subscriptionId)) {
      await updateBySubscriptionNo(sub.subscriptionNo, {
        status: SubscriptionStatus.CANCELED,
        canceledAt: new Date(),
        canceledEndAt: new Date(),
        canceledReason: 'Payment refunded',
        canceledReasonType: 'refund',
      });
      return;
    }
    const pm = await getPaymentManager();
    const provider = pm.getProvider(providerName);
    if (sub && provider?.cancelSubscription) {
      const canceled = await provider.cancelSubscription({
        subscriptionId: sub.subscriptionId,
      });
      const info = canceled.subscriptionInfo;
      await updateBySubscriptionNo(sub.subscriptionNo, {
        status: info?.status || SubscriptionStatus.PENDING_CANCEL,
        canceledAt: info?.canceledAt || new Date(),
        canceledEndAt: info?.canceledEndAt || sub.currentPeriodEnd,
        canceledReason: 'Payment refunded',
        canceledReasonType: 'refund',
      });
    }
  }
}

async function handlePaymentDisputed(session: any, providerName: string) {
  const existingOrder = await findOrderForAdjustment(session);
  if (!existingOrder) return;
  if (existingOrder.productId === SEEDREAM_IMAGE_PACK.id) {
    await updateSeedreamPackDispute(existingOrder.orderNo, 'open');
    return;
  }

  if (isMonthlyTrancheAnnual(existingOrder.productId)) {
    await db()
      .update(order)
      .set({ status: OrderStatus.DISPUTED })
      .where(eq(order.id, existingOrder.id));
  }

  if (existingOrder.creditsAmount) {
    await revokeByOrder({
      orderNo: existingOrder.orderNo,
      credits: existingOrder.creditsAmount,
      scene: 'dispute',
      description: 'Credits held during payment dispute',
    });
  }
  await db()
    .update(order)
    .set({ status: OrderStatus.DISPUTED })
    .where(eq(order.id, existingOrder.id));

  if (existingOrder.subscriptionNo) {
    if (!(await adjustmentAffectsCurrentAnnualPeriod(existingOrder))) return;
    const sub = await findBySubscriptionNo(existingOrder.subscriptionNo);
    if (sub && isPrepaidSubscriptionId(sub.subscriptionId)) {
      await updateBySubscriptionNo(sub.subscriptionNo, {
        status: SubscriptionStatus.PAUSED,
        canceledAt: new Date(),
        canceledEndAt: sub.currentPeriodEnd,
        canceledReason: 'Payment dispute opened',
        canceledReasonType: 'payment_dispute',
      });
      return;
    }
    const pm = await getPaymentManager();
    const provider = pm.getProvider(providerName);
    if (sub && provider?.cancelSubscription) {
      const canceled = await provider.cancelSubscription({
        subscriptionId: sub.subscriptionId,
      });
      const info = canceled.subscriptionInfo;
      await updateBySubscriptionNo(sub.subscriptionNo, {
        status: info?.status || SubscriptionStatus.PENDING_CANCEL,
        canceledAt: info?.canceledAt || new Date(),
        canceledEndAt: info?.canceledEndAt || sub.currentPeriodEnd,
        canceledReason: 'Payment dispute opened',
        canceledReasonType: 'payment_dispute',
      });
    }
  }
}

async function handlePaymentDisputeClosed(
  session: any,
  rawEvent: any,
  providerName: string
) {
  const existingOrder = await findOrderForAdjustment(session);
  if (!existingOrder) return;

  const dispute = rawEvent?.data?.object || {};
  if (existingOrder.productId === SEEDREAM_IMAGE_PACK.id) {
    if (dispute.status === 'won' || dispute.status === 'lost')
      await updateSeedreamPackDispute(existingOrder.orderNo, dispute.status);
    return;
  }
  if (dispute.status === 'won') {
    await restoreOrderDisputeCredits(existingOrder.orderNo);
    await db()
      .update(order)
      .set({ status: OrderStatus.PAID })
      .where(eq(order.id, existingOrder.id));

    if (existingOrder.subscriptionNo) {
      const sub = await findBySubscriptionNo(existingOrder.subscriptionNo);
      if (
        sub &&
        isPrepaidSubscriptionId(sub.subscriptionId) &&
        sub.status === SubscriptionStatus.PAUSED &&
        sub.canceledReasonType === 'payment_dispute'
      ) {
        await updateBySubscriptionNo(sub.subscriptionNo, {
          status:
            sub.currentPeriodEnd && sub.currentPeriodEnd > new Date()
              ? SubscriptionStatus.ACTIVE
              : SubscriptionStatus.EXPIRED,
          canceledAt: null,
          canceledEndAt: null,
          canceledReason: '',
          canceledReasonType: '',
        });
        return;
      }
      const pm = await getPaymentManager();
      const provider = pm.getProvider(providerName);
      if (
        sub?.status === SubscriptionStatus.PENDING_CANCEL &&
        sub.canceledReasonType === 'payment_dispute' &&
        provider?.resumeSubscription
      ) {
        const resumed = await provider.resumeSubscription({
          subscriptionId: sub.subscriptionId,
        });
        await updateBySubscriptionNo(sub.subscriptionNo, {
          status: resumed.subscriptionInfo?.status || SubscriptionStatus.ACTIVE,
          canceledAt: null,
          canceledEndAt: null,
          canceledReason: '',
          canceledReasonType: '',
        });
      }
    }
  } else if (dispute.status === 'lost') {
    await db()
      .update(order)
      .set({ status: OrderStatus.REFUNDED })
      .where(eq(order.id, existingOrder.id));

    if (existingOrder.subscriptionNo) {
      const sub = await findBySubscriptionNo(existingOrder.subscriptionNo);
      if (sub && isPrepaidSubscriptionId(sub.subscriptionId)) {
        await updateBySubscriptionNo(sub.subscriptionNo, {
          status: SubscriptionStatus.CANCELED,
          canceledAt: new Date(),
          canceledEndAt: new Date(),
          canceledReason: 'Payment dispute lost',
          canceledReasonType: 'payment_dispute',
        });
      }
    }
  }
}

// --- Subscription Updated ---

async function handleSubscriptionUpdated(session: any, provider: string) {
  if (!session.subscriptionId || !session.subscriptionInfo) return;

  const existingSub = await findByProviderSubscriptionId({
    provider,
    subscriptionId: session.subscriptionId,
  });
  if (!existingSub) {
    if (provider === 'waffo')
      throw new Error('Waffo initial subscription is not visible yet');
    return;
  }

  const info = session.subscriptionInfo;
  if (provider === 'waffo') {
    if (
      existingSub.userId !== session.metadata?.buyerIdentity ||
      existingSub.productId !== session.metadata?.sku
    ) {
      throw new Error('Waffo subscription identity does not match');
    }
    let prior = 0;
    try {
      prior =
        Date.parse(
          JSON.parse(existingSub.subscriptionResult || '{}').timestamp || ''
        ) || 0;
    } catch {
      /* Legacy snapshot. */
    }
    const incoming = Date.parse(session.subscriptionResult?.timestamp || '');
    if (
      !Number.isFinite(incoming) ||
      incoming < prior ||
      (existingSub.currentPeriodStart &&
        info.currentPeriodStart < existingSub.currentPeriodStart) ||
      existingSub.canceledReasonType === 'refund'
    )
      return;
  }
  await updateBySubscriptionNo(existingSub.subscriptionNo, {
    status: info.status,
    ...(provider === 'waffo'
      ? { subscriptionResult: JSON.stringify(session.subscriptionResult) }
      : {}),
    currentPeriodStart: info.currentPeriodStart,
    currentPeriodEnd: info.currentPeriodEnd,
    canceledAt: info.canceledAt || null,
    canceledEndAt: info.canceledEndAt || null,
    canceledReason: info.canceledReason || '',
    canceledReasonType: info.canceledReasonType || '',
  });
}

// --- Subscription Canceled ---

async function handleSubscriptionCanceled(session: any, provider: string) {
  if (provider === 'waffo') return handleSubscriptionUpdated(session, provider);
  if (!session.subscriptionId || !session.subscriptionInfo) return;

  const existingSub = await findByProviderSubscriptionId({
    provider,
    subscriptionId: session.subscriptionId,
  });
  if (!existingSub) return;

  const info = session.subscriptionInfo;
  await updateBySubscriptionNo(existingSub.subscriptionNo, {
    status: SubscriptionStatus.CANCELED,
    canceledAt: info.canceledAt,
    canceledEndAt: info.canceledEndAt,
    canceledReason: info.canceledReason,
    canceledReasonType: info.canceledReasonType,
  });
}

// --- Cancel subscription (user-initiated) ---

export async function cancelUserSubscription(params: {
  userId: string;
  subscriptionNo: string;
}) {
  const { userId, subscriptionNo } = params;

  const sub = await findBySubscriptionNo(subscriptionNo);
  if (!sub) throw new Error('Subscription not found');
  if (sub.userId !== userId) throw new Error('Forbidden');

  if (
    sub.status === SubscriptionStatus.CANCELED ||
    sub.status === SubscriptionStatus.EXPIRED
  ) {
    return sub;
  }

  if (isPrepaidSubscriptionId(sub.subscriptionId)) {
    throw new Error(
      'Prepaid memberships do not auto-renew and cannot be canceled.'
    );
  }

  const pm = await getPaymentManager();
  const provider = pm.getProvider(sub.paymentProvider);
  if (!provider || !provider.cancelSubscription) {
    throw new Error('Cancellation not supported for this provider');
  }

  const session = await provider.cancelSubscription({
    subscriptionId: sub.subscriptionId,
  });

  const info = session.subscriptionInfo;
  const updated = await updateBySubscriptionNo(subscriptionNo, {
    status: info?.status || SubscriptionStatus.CANCELED,
    canceledAt: info?.canceledAt || new Date(),
    canceledEndAt: info?.canceledEndAt || null,
    canceledReason: info?.canceledReason || 'Canceled by user',
    canceledReasonType: info?.canceledReasonType || 'user_request',
  });

  await safelyReconcileBusinessNotices(userId);
  return updated;
}

export async function resumeUserSubscription(params: {
  userId: string;
  subscriptionNo: string;
}) {
  const sub = await findBySubscriptionNo(params.subscriptionNo);
  if (!sub) throw new Error('Subscription not found');
  if (sub.userId !== params.userId) throw new Error('Forbidden');
  if (isPrepaidSubscriptionId(sub.subscriptionId)) {
    throw new Error('Prepaid memberships cannot be resumed.');
  }
  if (sub.status !== SubscriptionStatus.PENDING_CANCEL) return sub;

  const pm = await getPaymentManager();
  const provider = pm.getProvider(sub.paymentProvider);
  if (!provider?.resumeSubscription) {
    throw new Error('Resuming is not supported for this provider');
  }

  const session = await provider.resumeSubscription({
    subscriptionId: sub.subscriptionId,
    customerId: sub.paymentUserId || undefined,
  });
  const info = session.subscriptionInfo;
  const updated = await updateBySubscriptionNo(sub.subscriptionNo, {
    status: info?.status || SubscriptionStatus.ACTIVE,
    canceledAt: null,
    canceledEndAt: null,
    canceledReason: '',
    canceledReasonType: '',
  });
  await safelyReconcileBusinessNotices(params.userId);
  return updated;
}

export async function getUserBillingPortal(params: {
  userId: string;
  subscriptionNo: string;
}) {
  const sub = await findBySubscriptionNo(params.subscriptionNo);
  if (!sub) throw new Error('Subscription not found');
  if (sub.userId !== params.userId) throw new Error('Forbidden');
  if (isPrepaidSubscriptionId(sub.subscriptionId)) {
    throw new Error('Prepaid memberships do not have a billing portal.');
  }
  if (!sub.paymentUserId) throw new Error('Billing customer is unavailable');

  const pm = await getPaymentManager();
  const provider = pm.getProvider(sub.paymentProvider);
  if (!provider?.getPaymentBilling) {
    throw new Error('Billing portal is not supported for this provider');
  }
  const configs = await getAllConfigs();
  return provider.getPaymentBilling({
    customerId: sub.paymentUserId,
    returnUrl: `${configs.app_url || 'http://localhost:3000'}/settings/billing`,
  });
}

// --- Query helpers ---

export async function getUserOrders(userId: string) {
  return db()
    .select()
    .from(order)
    .where(and(eq(order.userId, userId), isNull(order.deletedAt)))
    .orderBy(desc(order.createdAt));
}
