import { PaymentInterval, PaymentType } from '@/core/payment/types';
import { additionalMembershipTiers } from '@/config/nov10-pricing';

export type PricingPlanInfo = {
  name: string;
  interval: PaymentInterval;
  intervalCount: number;
};

export type PricingProduct = {
  productId: string;
  productName: string;
  planName: string;
  description: string;
  type: PaymentType;
  priceInCents: number;
  currency: string;
  credits: number;
  creditsValidDays?: number;
  plan?: PricingPlanInfo;
  membership?: {
    renewalMode: 'auto' | 'prepaid';
    durationMonths?: number;
  };
  requiredProvider?: string;
  paymentMethodTypes?: string[];
  creditSchedule?: {
    kind: 'monthly';
    installments: 12;
    monthlyCredits: number;
  };
};

const subscription = (
  productId: string,
  name: string,
  priceInCents: number,
  credits: number,
  interval: PaymentInterval
): PricingProduct => ({
  productId,
  productName: name,
  planName: name,
  description: `${name} ${
    interval === PaymentInterval.MONTH ? 'Monthly' : 'Yearly'
  }`,
  type: PaymentType.SUBSCRIPTION,
  priceInCents,
  currency: 'usd',
  credits,
  plan: { name, interval, intervalCount: 1 },
  membership: { renewalMode: 'auto' },
  requiredProvider: 'stripe',
  paymentMethodTypes: ['card'],
});

const prepaidMonthlyMembership = (
  productId: string,
  name: string,
  priceInCents: number,
  credits: number
): PricingProduct => ({
  productId,
  productName: `${name} Prepaid Membership`,
  planName: name,
  description: `${name} monthly prepaid membership · one-time payment · no automatic renewal`,
  type: PaymentType.ONE_TIME,
  priceInCents,
  currency: 'usd',
  credits,
  plan: {
    name,
    interval: PaymentInterval.MONTH,
    intervalCount: 1,
  },
  membership: { renewalMode: 'prepaid', durationMonths: 1 },
  requiredProvider: 'stripe',
  paymentMethodTypes: ['alipay'],
});

const creditPack = (
  productId: string,
  name: string,
  priceInCents: number,
  credits: number
): PricingProduct => ({
  productId,
  productName: `${name} Credit Pack`,
  planName: name,
  description: `${credits.toLocaleString('en-US')} credits · one-time purchase · valid for 365 days`,
  type: PaymentType.ONE_TIME,
  priceInCents,
  currency: 'usd',
  credits,
  creditsValidDays: 365,
});

const annualMembership = (
  id: string,
  name: string,
  cents: number,
  monthlyCredits: number
): PricingProduct => ({
  ...subscription(id, name, cents, monthlyCredits, PaymentInterval.YEAR),
  description: `${name} annual membership · ${monthlyCredits} credits released each month · 12 monthly allotments`,
  creditSchedule: { kind: 'monthly', installments: 12, monthlyCredits },
});

const additionalMembershipProducts: Record<string, PricingProduct[]> = {};
for (const [tier, levels] of Object.entries(additionalMembershipTiers)) {
  const name = tier[0].toUpperCase() + tier.slice(1);
  additionalMembershipProducts[`${tier}_monthly`] = levels.map(
    ({ credits, monthly }) =>
      subscription(
        `${tier}_monthly_${credits}`,
        name,
        monthly,
        credits,
        PaymentInterval.MONTH
      )
  );
  additionalMembershipProducts[`${tier}_prepaid_monthly`] = levels.map(
    ({ credits, monthly }) =>
      prepaidMonthlyMembership(
        `${tier}_prepaid_monthly_${credits}`,
        name,
        monthly,
        credits
      )
  );
  additionalMembershipProducts[`${tier}_yearly_v2`] = levels.map(
    ({ credits, yearly }) =>
      annualMembership(`${tier}_yearly_v2_${credits}`, name, yearly, credits)
  );
}

export function getAdditionalMembershipProducts(baseProductId: string) {
  return Object.hasOwn(additionalMembershipProducts, baseProductId)
    ? additionalMembershipProducts[baseProductId]
    : undefined;
}

/** Server-authoritative catalog. Stripe Checkout uses inline price data. */
export const pricingCatalog: Record<string, PricingProduct> = {
  starter_monthly: subscription(
    'starter_monthly',
    'Starter',
    799,
    400,
    PaymentInterval.MONTH
  ),
  creator_monthly: subscription(
    'creator_monthly',
    'Creator',
    1899,
    1100,
    PaymentInterval.MONTH
  ),
  pro_monthly: subscription(
    'pro_monthly',
    'Pro',
    4499,
    2800,
    PaymentInterval.MONTH
  ),
  starter_prepaid_monthly: prepaidMonthlyMembership(
    'starter_prepaid_monthly',
    'Starter',
    799,
    400
  ),
  creator_prepaid_monthly: prepaidMonthlyMembership(
    'creator_prepaid_monthly',
    'Creator',
    1899,
    1100
  ),
  pro_prepaid_monthly: prepaidMonthlyMembership(
    'pro_prepaid_monthly',
    'Pro',
    4499,
    2800
  ),
  credits_boost: creditPack('credits_boost', 'Mini Pack', 299, 100),
  credits_flex: creditPack('credits_flex', 'Flex', 1099, 600),
  credits_power: creditPack('credits_power', 'Power', 2599, 1500),
  credits_flex_v2: creditPack('credits_flex_v2', 'Flex', 1099, 450),
  credits_power_v2: creditPack('credits_power_v2', 'Power', 2599, 1200),
  starter_yearly_v2: annualMembership(
    'starter_yearly_v2',
    'Starter',
    9170,
    400
  ),
  creator_yearly_v2: annualMembership(
    'creator_yearly_v2',
    'Creator',
    20390,
    1100
  ),
  pro_yearly_v2: annualMembership('pro_yearly_v2', 'Pro', 45890, 2800),
  starter_yearly: subscription(
    'starter_yearly',
    'Starter',
    9170,
    4800,
    PaymentInterval.YEAR
  ),
  creator_yearly: subscription(
    'creator_yearly',
    'Creator',
    20390,
    13200,
    PaymentInterval.YEAR
  ),
  pro_yearly: subscription(
    'pro_yearly',
    'Pro',
    45890,
    33600,
    PaymentInterval.YEAR
  ),
  ...Object.fromEntries(
    Object.values(additionalMembershipProducts)
      .flat()
      .map((product) => [product.productId, product])
  ),
};

export function getPricingProduct(productId: string): PricingProduct | null {
  const product =
    productId && Object.hasOwn(pricingCatalog, productId)
      ? pricingCatalog[productId]
      : undefined;
  // Legacy all-at-once annual SKUs remain unavailable; v2 delivers monthly.
  if (
    product?.plan?.interval === PaymentInterval.YEAR &&
    !product.creditSchedule
  )
    return null;
  return product ?? null;
}

export function isRetiredPricingProduct(productId: string) {
  return productId === 'credits_flex' || productId === 'credits_power';
}

export function listPricingProducts(): PricingProduct[] {
  return Object.values(pricingCatalog).filter(
    (product) =>
      !isRetiredPricingProduct(product.productId) &&
      getPricingProduct(product.productId)
  );
}
