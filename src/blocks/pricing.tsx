import { useEffect, useRef, useState } from 'react';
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
  TicketPercent,
  WandSparkles,
} from 'lucide-react';

import { useSession } from '@/core/auth/client';
import { Link, useRouter } from '@/core/i18n/navigation';
import {
  getAdditionalMembershipProducts,
  pricingCatalog,
} from '@/config/pricing';
import { productCredits, welcomeReward } from '@/config/product-facts';
import { trackFunnelEvent } from '@/lib/analytics-events';
import {
  RETENTION_KEYS,
  RETENTION_SELECTION_CHANGED,
} from '@/lib/checkout-retention';
import { SIGNUP_REQUEST_EVENT } from '@/lib/nov10-ui';
import { toast } from '@/lib/toast';
import { offerClock } from '@/lib/welcome-offer';
import { m } from '@/paraglide/messages.js';
import { getLocale, localizeHref } from '@/paraglide/runtime.js';
import { useBlackFridayPresentation } from '@/hooks/use-black-friday-presentation';
import { useMembershipOffer } from '@/hooks/use-membership-offer';
import { usePublicConfig } from '@/hooks/use-public-config';
import { PricingRetention } from '@/blocks/pricing-retention';
import { MembershipDeadline } from '@/components/membership-deadline';

import '@/styles/black-friday.css';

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
  const blackFriday = useBlackFridayPresentation();
  // Prerender has no account config. A warm HTTP cache can resolve the query
  // before hydration reaches this block; reveal runtime-only rewards after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reward = mounted ? welcomeReward(publicConfig.data) : null;
  const [returningPlanId, setReturningPlanId] = useState<string | undefined>();
  const pricingRoot = useRef<HTMLDivElement>(null);
  const exposedFamilies = useRef(new Set<string>());
  const location = compact ? 'homepage' : 'pricing';

  useEffect(() => {
    if (!compact) trackFunnelEvent('pricing_view');
  }, [compact]);

  useEffect(() => {
    const root = pricingRoot.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const timers = new Map<Element, ReturnType<typeof setTimeout>>();
    const clearTimers = () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.5) {
            clearTimeout(timers.get(entry.target));
            timers.delete(entry.target);
            continue;
          }
          const family = (entry.target as HTMLElement).dataset.pricingFamily;
          if (!family || exposedFamilies.current.has(family)) continue;
          if (timers.has(entry.target)) continue;
          timers.set(
            entry.target,
            setTimeout(() => {
              timers.delete(entry.target);
              if (
                !entry.target.isConnected ||
                document.hidden ||
                exposedFamilies.current.has(family)
              )
                return;
              exposedFamilies.current.add(family);
              trackFunnelEvent('pricing_exposed', {
                location,
                product_family: family,
                locale: getLocale(),
              });
              observer.unobserve(entry.target);
            }, 500)
          );
        }
      },
      { threshold: 0.5 }
    );
    const observeCards = () => {
      clearTimers();
      observer.disconnect();
      root
        .querySelectorAll('[data-pricing-family]')
        .forEach((card) => observer.observe(card));
    };
    const changes = new MutationObserver(observeCards);
    changes.observe(root, { childList: true, subtree: true });
    observeCards();
    return () => {
      changes.disconnect();
      clearTimers();
      observer.disconnect();
    };
  }, [location]);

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
          interval: m['pricing.unit.month'](),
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
          interval: m['pricing.unit.month'](),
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
          interval: m['pricing.unit.month'](),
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
        interval: m['pricing.unit.year'](),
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
        interval: m['pricing.unit.year'](),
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
        interval: m['pricing.unit.year'](),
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
  function formatPlan(groupKey: string, plan: PricingPlan): PricingPlan {
    const regular = pricingCatalog[plan.productId ?? ''];
    const current = membershipOffer.products?.find(
      (product) => product.productId === plan.productId
    );
    const discounted =
      (current?.retentionOffer ||
        (current?.offer && current.offer.state !== 'expired')) &&
      current.priceInCents < (current.listPriceInCents ?? 0);
    const currency =
      current?.currency ?? regular?.currency ?? plan.currency ?? 'usd';
    const original = new Intl.NumberFormat(getLocale(), {
      style: 'currency',
      currency,
      currencyDisplay: 'code',
    }).format(
      (current?.listPriceInCents ??
        regular?.priceInCents ??
        plan.priceInCents ??
        0) / 100
    );
    const amount =
      current?.priceInCents ?? regular?.priceInCents ?? plan.priceInCents ?? 0;
    const monthly =
      groupKey === 'yearly' && plan.productId
        ? pricingCatalog[plan.productId.replace('_yearly_v2', '_monthly')]
        : undefined;
    return {
      ...plan,
      price: new Intl.NumberFormat(getLocale(), {
        style: 'currency',
        currency,
      }).format(amount / 100),
      currency,
      priceInCents: amount,
      listPriceInCents:
        current?.listPriceInCents ?? regular?.priceInCents ?? plan.priceInCents,
      credits: productCredits(plan.productId ?? '', plan.credits ?? 0),
      originalPrice: discounted ? original : undefined,
      promotionLabel: discounted
        ? current?.retentionOffer
          ? m['retention.offer.badge']()
          : blackFriday
            ? m['black_friday.badge']()
            : m['offer.badge']()
        : undefined,
      annualMonthlyTotalInCents:
        monthly &&
        regular?.currency === monthly.currency &&
        regular.creditSchedule?.monthlyCredits === monthly.credits
          ? monthly.priceInCents * 12
          : undefined,
      billingCompact: discounted,
      billingNote: discounted
        ? current.recurring
          ? current.billingInterval === 'year'
            ? m['offer.renewal_year_short']({ price: original })
            : m['offer.renewal_month_short']({ price: original })
          : m['offer.prepaid_short']()
        : plan.billingNote,
      // Account credits stay unchanged; model costs are quoted by the server.
      features: [
        {
          icon: Sparkles,
          label: `${productCredits(plan.productId ?? '', plan.credits ?? 0).toLocaleString(getLocale())} ${m['growth.rewards.credit_unit']()}`,
        },
        { icon: Images, label: m['landing.pricing.selected_quote']() },
        ...plan.features.filter(
          (feature) =>
            typeof feature === 'string' ||
            (feature.icon !== Images && feature.icon !== Sparkles)
        ),
      ],
    };
  }
  const honestGroups: PricingGroup[] = prioritizedGroups.map((group) => ({
    ...group,
    plans: group.plans.map((plan) => ({
      ...formatPlan(group.key, plan),
      alternatives: getAdditionalMembershipProducts(plan.productId ?? '')?.map(
        (product) =>
          formatPlan(group.key, {
            ...plan,
            id: product.productId.replaceAll('_', '-'),
            productId: product.productId,
            productName: product.productName,
            priceInCents: product.priceInCents,
            credits: product.credits,
            billingNote: product.creditSchedule
              ? m['pricing.annual.note']({ credits: product.credits })
              : plan.billingNote,
          })
      ),
    })),
  }));
  const groups: PricingGroup[] = compact
    ? honestGroups.filter((group) =>
        ['credit-packs', 'monthly', 'yearly'].includes(group.key)
      )
    : honestGroups;

  useEffect(() => {
    if (compact) return;
    const restoreSelection = () => {
      try {
        const productId = sessionStorage.getItem(
          RETENTION_KEYS.selectedProduct
        );
        if (!productId) return;
        const plan = groups
          .flatMap((group) =>
            group.plans.flatMap((item) => [item, ...(item.alternatives ?? [])])
          )
          .find((item) => item.productId === productId);
        if (!plan) return;
        sessionStorage.removeItem(RETENTION_KEYS.selectedProduct);
        setReturningPlanId(plan.id);
        pricingRoot.current?.scrollIntoView({ block: 'start' });
      } catch {
        /* Optional selection restoration never blocks pricing or checkout. */
      }
    };
    restoreSelection();
    window.addEventListener(RETENTION_SELECTION_CHANGED, restoreSelection);
    return () =>
      window.removeEventListener(RETENTION_SELECTION_CHANGED, restoreSelection);
  }, [groups, compact]);

  function handleCheckout(plan: PricingPlan) {
    if (!plan.productId) return;
    trackFunnelEvent(
      plan.productId.startsWith('credits_')
        ? 'credit_pack_clicked'
        : 'subscription_clicked',
      { product: plan.productId, product_id: plan.productId, location }
    );
    const returnPath =
      new URLSearchParams(window.location.search).get('redirect') ||
      '/settings/billing';
    const destination =
      '/checkout?product=' +
      encodeURIComponent(plan.productId) +
      '&redirect=' +
      encodeURIComponent(returnPath);
    if (
      !session?.user &&
      plan.productId.startsWith('credits_') &&
      !window.dispatchEvent(
        new CustomEvent(SIGNUP_REQUEST_EVENT, {
          cancelable: true,
          detail: { callback: localizeHref(destination) },
        })
      )
    )
      return;
    router.push(destination);
  }

  return (
    <section
      id="pricing"
      data-black-friday={blackFriday || undefined}
      className="border-border relative isolate overflow-hidden border-t px-3 py-6 sm:px-4 sm:py-32"
    >
      <div className="relative z-10 mx-auto max-w-6xl">
        {showHeader && (
          <div
            data-tour="subscription-overview"
            className="mb-4 text-center sm:mb-16"
          >
            <p className="text-primary mb-2 text-xs font-semibold tracking-[0.2em] uppercase sm:mb-3">
              {m['landing.pricing.eyebrow']()}
            </p>
            <Heading className="font-serif text-2xl tracking-tight sm:text-5xl">
              {title ?? m['landing.pricing.title']()}
            </Heading>
            <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-sm leading-relaxed sm:mt-5 sm:text-base">
              {compact
                ? m['landing.pricing.homepage_description']()
                : m['landing.pricing.description']()}
            </p>
            <p className="text-muted-foreground mt-3 text-xs">
              {m['landing.pricing.credit_note']()}
            </p>
          </div>
        )}
        {blackFriday && membershipOffer.offer?.state === 'preview' && (
          <aside
            className="black-friday-preview"
            aria-label={m['black_friday.title']()}
          >
            <div>
              <span className="black-friday-kicker">
                {m['black_friday.label']()}
              </span>
              <h3>{m['black_friday.title']()}</h3>
              <p>{m['offer.preview']()}</p>
              <small>{m['offer.scope']()}</small>
            </div>
            <Link
              href="/sign-in?callbackUrl=%2Fpricing"
              className="black-friday-cta"
            >
              {m['offer.start']()}
            </Link>
          </aside>
        )}
        {membershipOffer.signedIn &&
          membershipOffer.offer?.state === 'active' && (
            <MembershipDeadline
              seasonal={blackFriday}
              remainingMs={membershipOffer.offer.remainingMs}
              percentOff={membershipOffer.offer.percentOff}
              copy={{
                title: blackFriday
                  ? m['black_friday.title']()
                  : m['offer.deadline_title'](),
                description: m['offer.deadline_description'](),
                remaining: m['offer.deadline_remaining'](),
                units: [
                  m['offer.hours'](),
                  m['offer.minutes'](),
                  m['offer.seconds'](),
                ],
                discount: m['offer.deadline_discount'](),
                conditions: m['offer.deadline_conditions'](),
                accessible: m['offer.card_active']({
                  time: offerClock(membershipOffer.offer.remainingMs),
                }),
              }}
            />
          )}
        {!compact &&
          membershipOffer.retention &&
          membershipOffer.retention.remainingMs > 0 && (
            <aside
              className="retention-offer-applied"
              aria-label={m['retention.offer.applied']()}
            >
              <TicketPercent size={24} aria-hidden="true" />
              <div>
                <strong>{m['retention.offer.applied']()}</strong>
                <p>{m['retention.offer.scope']()}</p>
                <details>
                  <summary>{m['offer.rules']()}</summary>
                  <p>{m['retention.offer.terms']()}</p>
                </details>
              </div>
              <span>
                {m['retention.offer.remaining']()}
                <strong role="timer" aria-live="off">
                  {offerClock(membershipOffer.retention.remainingMs)}
                </strong>
              </span>
            </aside>
          )}
        <div ref={pricingRoot}>
          {!compact && (
            <PricingRetention
              onApplyOffer={() => {
                pricingRoot.current?.scrollIntoView({
                  behavior: matchMedia('(prefers-reduced-motion: reduce)')
                    .matches
                    ? 'instant'
                    : 'smooth',
                  block: 'start',
                });
              }}
            />
          )}
          <PricingTable
            enhancedLayout
            groups={groups.map((group) => ({
              ...group,
              tabTitle:
                group.key === 'credit-packs'
                  ? m['pricing.tabs.credits']()
                  : group.key === 'monthly'
                    ? m['pricing.tabs.monthly']()
                    : group.key === 'yearly'
                      ? m['pricing.tabs.yearly']()
                      : undefined,
              tabCaption:
                group.key === 'credit-packs'
                  ? m['pricing.tabs.once']()
                  : ['monthly', 'yearly'].includes(group.key)
                    ? m['pricing.tabs.renew']()
                    : undefined,
              description:
                group.key === 'credit-packs'
                  ? m['pricing.method.credits']()
                  : group.key === 'monthly'
                    ? m['pricing.method.monthly']()
                    : group.key === 'yearly'
                      ? m['pricing.method.yearly']()
                      : undefined,
            }))}
            onCheckout={handleCheckout}
            selectedPlanId={returningPlanId}
            showAllGroups={false}
          />
        </div>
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
