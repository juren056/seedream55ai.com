import { useEffect, useState } from 'react';
import {
  Boxes,
  CalendarDays,
  Check,
  Clock3,
  Code2,
  CreditCard,
  Gauge,
  Images,
  LockKeyhole,
  Mail,
  Sparkles,
  WandSparkles,
} from 'lucide-react';
import { toast } from 'sonner';

import { useSession } from '@/core/auth/client';
import { Link, useRouter } from '@/core/i18n/navigation';
import { pricingCatalog } from '@/config/pricing';
import { productCredits, welcomeReward } from '@/config/product-facts';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { offerClock } from '@/lib/welcome-offer';
import { m } from '@/paraglide/messages.js';
import { useMembershipOffer } from '@/hooks/use-membership-offer';
import { usePublicConfig } from '@/hooks/use-public-config';
import {
  PricingTable,
  type PricingGroup,
  type PricingPlan,
} from '@/components/pricing-table';

export function Pricing({
  title,
  headingLevel = 'h2',
  compact = false,
  showHeader = true,
}: {
  title?: string;
  headingLevel?: 'h1' | 'h2';
  compact?: boolean;
  showHeader?: boolean;
} = {}) {
  const router = useRouter();
  const { data: session } = useSession();
  const publicConfig = usePublicConfig();
  const membershipOffer = useMembershipOffer();
  // Prerender has no account config. A warm HTTP cache can resolve the query
  // before hydration reaches this block; reveal runtime-only rewards after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reward = mounted ? welcomeReward(publicConfig.data) : null;
  const [returningPlanId, setReturningPlanId] = useState<string | undefined>();

  useEffect(() => {
    if (!compact) trackFunnelEvent('pricing_view');
  }, [compact]);

  useEffect(() => {
    if (!session?.user) return;
    let planId: string | null;
    try {
      planId = window.sessionStorage.getItem('image-studio:pending-plan');
    } catch {
      return; // Optional login-return state must not block the homepage.
    }
    if (!planId) return;
    setReturningPlanId(planId);
    try {
      window.sessionStorage.removeItem('image-studio:pending-plan');
    } catch {
      /* Keep the restored choice usable without optional storage. */
    }
    window.setTimeout(
      () =>
        document
          .getElementById('pricing')
          ?.scrollIntoView({ behavior: 'smooth' }),
      100
    );
    toast.info(m['landing.pricing.plan_restored']());
  }, [session?.user]);
  const Heading = headingLevel;

  const starterFeatures = [
    { icon: Images, label: m['landing.pricing.feature_starter_images']() },
    { icon: Sparkles, label: m['landing.pricing.feature_starter_credits']() },
    { icon: LockKeyhole, label: m['landing.pricing.feature_private']() },
    { icon: Gauge, label: m['landing.pricing.feature_two_jobs']() },
    { icon: Clock3, label: m['landing.pricing.feature_30_history']() },
    { icon: Mail, label: m['landing.pricing.feature_email_support']() },
  ];
  const creatorFeatures = [
    { icon: Check, label: m['landing.pricing.feature_everything_starter']() },
    { icon: Images, label: m['landing.pricing.feature_creator_images']() },
    { icon: Sparkles, label: m['landing.pricing.feature_creator_credits']() },
    { icon: Boxes, label: m['landing.pricing.feature_batch_four']() },
    { icon: Gauge, label: m['landing.pricing.feature_priority']() },
    { icon: WandSparkles, label: m['landing.pricing.feature_upscales_20']() },
  ];
  const proFeatures = [
    { icon: Check, label: m['landing.pricing.feature_everything_creator']() },
    { icon: Images, label: m['landing.pricing.feature_pro_images']() },
    { icon: Sparkles, label: m['landing.pricing.feature_pro_credits']() },
    { icon: Boxes, label: m['landing.pricing.feature_batch_eight']() },
    { icon: Code2, label: m['landing.pricing.feature_api_access']() },
    { icon: Clock3, label: m['landing.pricing.feature_365_history']() },
  ];
  const boostFeatures = [
    { icon: Sparkles, label: m['landing.pricing.pack_boost_credits']() },
    { icon: Images, label: m['landing.pricing.pack_boost_images']() },
    { icon: CreditCard, label: m['landing.pricing.pack_one_time']() },
    { icon: CalendarDays, label: m['landing.pricing.pack_validity']() },
  ];
  const flexFeatures = [
    { icon: Sparkles, label: m['landing.pricing.pack_flex_credits']() },
    { icon: Images, label: m['landing.pricing.pack_flex_images']() },
    { icon: CreditCard, label: m['landing.pricing.pack_one_time']() },
    { icon: CalendarDays, label: m['landing.pricing.pack_validity']() },
  ];
  const powerFeatures = [
    { icon: Sparkles, label: m['landing.pricing.pack_power_credits']() },
    { icon: Images, label: m['landing.pricing.pack_power_images']() },
    { icon: CreditCard, label: m['landing.pricing.pack_one_time']() },
    { icon: CalendarDays, label: m['landing.pricing.pack_validity']() },
  ];

  const fullGroups: PricingGroup[] = [
    {
      key: 'monthly',
      label: m['landing.pricing.card_monthly'](),
      plans: [
        {
          id: 'starter-monthly',
          name: m['landing.pricing.starter'](),
          description: m['landing.pricing.starter_desc'](),
          price: '$7.99',
          originalPrice: '$12',
          promotionLabel: m['landing.pricing.limited_offer'](),
          interval: 'mo',
          billingNote: m['landing.pricing.auto_renew_note'](),
          features: starterFeatures,
          productId: 'starter_monthly',
          paymentProvider: 'stripe',
          priceInCents: 799,
          currency: 'usd',
          credits: 400,
          plan: { name: 'Starter', interval: 'month', intervalCount: 1 },
        },
        {
          id: 'creator-monthly',
          name: m['landing.pricing.creator'](),
          description: m['landing.pricing.creator_desc'](),
          price: '$18.99',
          originalPrice: '$29',
          promotionLabel: m['landing.pricing.limited_offer'](),
          interval: 'mo',
          billingNote: m['landing.pricing.auto_renew_note'](),
          featured: true,
          badge: m['landing.pricing.popular'](),
          features: creatorFeatures,
          productId: 'creator_monthly',
          paymentProvider: 'stripe',
          priceInCents: 1899,
          currency: 'usd',
          credits: 1100,
          plan: { name: 'Creator', interval: 'month', intervalCount: 1 },
        },
        {
          id: 'pro-monthly',
          name: m['landing.pricing.pro'](),
          description: m['landing.pricing.pro_desc'](),
          price: '$44.99',
          originalPrice: '$69',
          promotionLabel: m['landing.pricing.limited_offer'](),
          interval: 'mo',
          billingNote: m['landing.pricing.auto_renew_note'](),
          badge: m['landing.pricing.best_value'](),
          features: proFeatures,
          productId: 'pro_monthly',
          paymentProvider: 'stripe',
          priceInCents: 4499,
          currency: 'usd',
          credits: 2800,
          plan: { name: 'Pro', interval: 'month', intervalCount: 1 },
        },
      ],
    },
    {
      key: 'prepaid-monthly',
      label: m['landing.pricing.alipay_prepaid'](),
      plans: [
        {
          id: 'starter-prepaid-monthly',
          name: m['landing.pricing.starter'](),
          description: m['landing.pricing.starter_desc'](),
          price: '$7.99',
          originalPrice: '$12',
          promotionLabel: m['landing.pricing.limited_offer'](),
          billingNote: m['landing.pricing.prepaid_note'](),
          features: starterFeatures,
          buttonText: m['landing.pricing.prepay_alipay'](),
          productId: 'starter_prepaid_monthly',
          productName: 'Starter Prepaid Membership',
          paymentProvider: 'stripe',
          priceInCents: 799,
          currency: 'usd',
          credits: 400,
          plan: { name: 'Starter', interval: 'month', intervalCount: 1 },
        },
        {
          id: 'creator-prepaid-monthly',
          name: m['landing.pricing.creator'](),
          description: m['landing.pricing.creator_desc'](),
          price: '$18.99',
          originalPrice: '$29',
          promotionLabel: m['landing.pricing.limited_offer'](),
          featured: true,
          badge: m['landing.pricing.popular'](),
          billingNote: m['landing.pricing.prepaid_note'](),
          features: creatorFeatures,
          buttonText: m['landing.pricing.prepay_alipay'](),
          productId: 'creator_prepaid_monthly',
          productName: 'Creator Prepaid Membership',
          paymentProvider: 'stripe',
          priceInCents: 1899,
          currency: 'usd',
          credits: 1100,
          plan: { name: 'Creator', interval: 'month', intervalCount: 1 },
        },
        {
          id: 'pro-prepaid-monthly',
          name: m['landing.pricing.pro'](),
          description: m['landing.pricing.pro_desc'](),
          price: '$44.99',
          originalPrice: '$69',
          promotionLabel: m['landing.pricing.limited_offer'](),
          badge: m['landing.pricing.best_value'](),
          billingNote: m['landing.pricing.prepaid_note'](),
          features: proFeatures,
          buttonText: m['landing.pricing.prepay_alipay'](),
          productId: 'pro_prepaid_monthly',
          productName: 'Pro Prepaid Membership',
          paymentProvider: 'stripe',
          priceInCents: 4499,
          currency: 'usd',
          credits: 2800,
          plan: { name: 'Pro', interval: 'month', intervalCount: 1 },
        },
      ],
    },
    {
      key: 'credit-packs',
      label: m['landing.pricing.credit_packs'](),
      plans: [
        {
          id: 'credits-boost',
          name: m['landing.pricing.pack_boost'](),
          description: m['landing.pricing.pack_boost_desc'](),
          price: '$2.99',
          originalPrice: '$9',
          promotionLabel: m['landing.pricing.limited_offer'](),
          features: boostFeatures,
          buttonText: m['landing.pricing.buy_credits'](),
          productId: 'credits_boost',
          productName: 'Mini Credit Pack',
          priceInCents: 299,
          currency: 'usd',
          credits: 100,
          creditsValidDays: 365,
        },
        {
          id: 'credits-flex',
          name: m['landing.pricing.pack_flex'](),
          description: m['landing.pricing.pack_flex_desc'](),
          price: '$10.99',
          originalPrice: '$22',
          promotionLabel: m['landing.pricing.limited_offer'](),
          featured: true,
          badge: m['landing.pricing.popular'](),
          features: flexFeatures,
          buttonText: m['landing.pricing.buy_credits'](),
          productId: 'credits_flex_v2',
          productName: 'Flex Credit Pack',
          priceInCents: 1099,
          currency: 'usd',
          credits: 450,
          creditsValidDays: 365,
        },
        {
          id: 'credits-power',
          name: m['landing.pricing.pack_power'](),
          description: m['landing.pricing.pack_power_desc'](),
          price: '$25.99',
          originalPrice: '$49',
          promotionLabel: m['landing.pricing.limited_offer'](),
          badge: m['landing.pricing.best_value'](),
          features: powerFeatures,
          buttonText: m['landing.pricing.buy_credits'](),
          productId: 'credits_power_v2',
          productName: 'Power Credit Pack',
          priceInCents: 2599,
          currency: 'usd',
          credits: 1200,
          creditsValidDays: 365,
        },
      ],
    },
  ];

  fullGroups.push({
    key: 'yearly',
    label: m['landing.pricing.yearly'](),
    plans: [
      {
        id: 'starter-yearly',
        name: m['landing.pricing.starter'](),
        description: m['landing.pricing.starter_desc'](),
        price: '$91.70',
        interval: 'yr',
        billingNote: m['pricing.annual.note']({ credits: 400 }),
        features: starterFeatures,
        productId: 'starter_yearly_v2',
        paymentProvider: 'stripe',
        priceInCents: 9170,
        currency: 'usd',
        credits: 400,
        plan: { name: 'Starter', interval: 'year', intervalCount: 1 },
      },
      {
        id: 'creator-yearly',
        name: m['landing.pricing.creator'](),
        description: m['landing.pricing.creator_desc'](),
        price: '$203.90',
        interval: 'yr',
        billingNote: m['pricing.annual.note']({ credits: 1100 }),
        features: creatorFeatures,
        featured: true,
        badge: m['landing.pricing.popular'](),
        productId: 'creator_yearly_v2',
        paymentProvider: 'stripe',
        priceInCents: 20390,
        currency: 'usd',
        credits: 1100,
        plan: { name: 'Creator', interval: 'year', intervalCount: 1 },
      },
      {
        id: 'pro-yearly',
        name: m['landing.pricing.pro'](),
        description: m['landing.pricing.pro_desc'](),
        price: '$458.90',
        interval: 'yr',
        billingNote: m['pricing.annual.note']({ credits: 2800 }),
        features: proFeatures,
        productId: 'pro_yearly_v2',
        paymentProvider: 'stripe',
        priceInCents: 45890,
        currency: 'usd',
        credits: 2800,
        plan: { name: 'Pro', interval: 'year', intervalCount: 1 },
      },
    ],
  });

  const prioritizedGroups = [
    fullGroups.find((group) => group.key === 'credit-packs'),
    ...fullGroups.filter((group) => group.key !== 'credit-packs'),
  ].filter((group): group is PricingGroup => Boolean(group));
  const honestGroups: PricingGroup[] = prioritizedGroups.map((group) => ({
    ...group,
    plans: group.plans.map((plan) => {
      const regular = pricingCatalog[plan.productId ?? ''];
      const current = membershipOffer.products?.find(
        (product) => product.productId === plan.productId
      );
      const discounted =
        current?.offer &&
        current.offer.state !== 'expired' &&
        current.priceInCents < (current.listPriceInCents ?? 0);
      const original = `$${((regular?.priceInCents ?? plan.priceInCents ?? 0) / 100).toFixed(2)}`;
      const amount =
        current?.priceInCents ??
        regular?.priceInCents ??
        plan.priceInCents ??
        0;
      return {
        ...plan,
        price: `$${(amount / 100).toFixed(2)}`,
        priceInCents: amount,
        credits: productCredits(plan.productId ?? '', plan.credits ?? 0),
        originalPrice: discounted ? original : undefined,
        promotionLabel: current
          ? current.offer
            ? discounted
              ? current.offer.state === 'preview'
                ? m['offer.card_preview']()
                : m['offer.card_active']({
                    time: offerClock(membershipOffer.offer?.remainingMs ?? 0),
                  })
              : m['offer.expired']()
            : m['offer.excluded']()
          : undefined,
        billingNote: discounted
          ? `${plan.billingNote ?? ''} ${current.recurring ? m['offer.renewal']({ price: original }) : m['offer.prepaid']()}`
          : plan.billingNote,
        // Account credits stay unchanged; model costs are quoted by the server.
        features: [
          {
            icon: Sparkles,
            label: `${productCredits(plan.productId ?? '', plan.credits ?? 0).toLocaleString()} ${m['growth.rewards.credit_unit']()}`,
          },
          { icon: Images, label: m['landing.pricing.selected_quote']() },
          ...plan.features.filter(
            (feature) =>
              typeof feature === 'string' ||
              (feature.icon !== Images && feature.icon !== Sparkles)
          ),
        ],
      };
    }),
  }));
  const groups: PricingGroup[] = compact
    ? honestGroups.filter((group) =>
        ['credit-packs', 'monthly', 'yearly'].includes(group.key)
      )
    : honestGroups;

  function handleCheckout(plan: PricingPlan) {
    if (!plan.productId) return;
    trackFunnelEvent(
      plan.productId.startsWith('credits_')
        ? 'credit_pack_clicked'
        : 'subscription_clicked',
      { product: plan.productId }
    );
    const returnPath =
      new URLSearchParams(window.location.search).get('redirect') ||
      '/settings/billing';
    router.push(
      '/checkout?product=' +
        encodeURIComponent(plan.productId) +
        '&redirect=' +
        encodeURIComponent(returnPath)
    );
  }

  return (
    <section
      id="pricing"
      className="border-border relative isolate overflow-hidden border-t px-3 py-16 sm:px-4 sm:py-32"
    >
      <div className="relative z-10 mx-auto max-w-6xl">
        {showHeader && (
          <div
            data-tour="subscription-overview"
            className="mb-9 text-center sm:mb-16"
          >
            <p className="text-primary mb-3 text-xs font-semibold tracking-[0.2em] uppercase">
              {m['landing.pricing.eyebrow']()}
            </p>
            <Heading className="font-serif text-4xl tracking-tight sm:text-5xl">
              {title ?? m['landing.pricing.title']()}
            </Heading>
            <p className="text-muted-foreground mx-auto mt-4 max-w-2xl text-sm leading-relaxed sm:mt-5 sm:text-base">
              {compact
                ? m['landing.pricing.homepage_description']()
                : m['landing.pricing.description']()}
            </p>
            <p className="text-muted-foreground mt-3 text-xs">
              {m['landing.pricing.credit_note']()}
            </p>
          </div>
        )}
        <PricingTable
          groups={groups}
          onCheckout={handleCheckout}
          selectedPlanId={returningPlanId}
          showAllGroups={compact}
        />
        {membershipOffer.offer && (
          <details className="membership-offer-note">
            <summary>{m['offer.rules']()}</summary>
            <p>{m['offer.terms']()}</p>
          </details>
        )}
        <p className="text-muted-foreground mx-auto mt-5 max-w-3xl text-center text-xs leading-5">
          {m['landing.pricing.estimate_conditions']()}{' '}
          <Link href="/refund-policy" className="underline underline-offset-2">
            {m['landing.footer.refunds']()}
          </Link>
          {' · '}
          <Link
            href="/settings/billing"
            className="underline underline-offset-2"
          >
            {m['landing.pricing.manage_renewal']()}
          </Link>
        </p>
        {reward && (
          <p className="text-muted-foreground mx-auto mt-3 max-w-3xl text-center text-xs leading-5">
            {reward.days > 0
              ? m['landing.pricing.signup_reward']({
                  amount: reward.amount,
                  days: reward.days,
                })
              : m['landing.pricing.signup_reward_no_expiry']({
                  amount: reward.amount,
                })}{' '}
            {m['landing.pricing.signup_conditions']()}
          </p>
        )}
        {compact ? (
          <div className="mt-8 text-center">
            <Link
              href="/pricing"
              className="text-primary hover:text-primary/80 text-sm font-semibold underline underline-offset-4"
            >
              {m['landing.pricing.view_all']()}
            </Link>
          </div>
        ) : (
          <p className="text-muted-foreground mx-auto mt-7 max-w-3xl text-center text-xs leading-5">
            {m['landing.pricing.legal_prefix']()}{' '}
            <Link
              href="/terms-of-service"
              className="underline underline-offset-2"
            >
              {m['landing.footer.terms']()}
            </Link>{' '}
            {m['landing.pricing.legal_and']()}{' '}
            <Link
              href="/refund-policy"
              className="underline underline-offset-2"
            >
              {m['landing.footer.refunds']()}
            </Link>
            {m['landing.pricing.legal_suffix']()}
          </p>
        )}
      </div>
    </section>
  );
}
