import { useEffect, useState, type ComponentType, type SVGProps } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Palette,
  Sparkles,
} from 'lucide-react';

import { apiPost } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { usePriceReference } from '@/hooks/use-price-reference';
import { CreditRange } from '@/components/credit-range';
import { FitPrice } from '@/components/fit-price';
import { Button } from '@/components/ui/button';

import '@/styles/pricing-emphasis.css';
import '@/styles/price-reference.css';

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

export type PricingFeature =
  | string
  | { icon?: IconComponent; label: string; tooltip?: string };

export interface PricingPlan {
  id: string;
  name: string;
  description?: string;
  price: string;
  originalPrice?: string;
  currency?: string;
  interval?: string;
  featured?: boolean;
  badge?: string;
  promotionLabel?: string;
  annualMonthlyTotalInCents?: number;
  alternatives?: PricingPlan[];
  billingNote?: string;
  billingCompact?: boolean;
  features: PricingFeature[];
  buttonText?: string;
  productId?: string;
  productName?: string;
  paymentProvider?: string;
  priceInCents?: number;
  listPriceInCents?: number;
  credits?: number;
  creditsValidDays?: number;
  plan?: {
    name: string;
    interval: string;
    intervalCount: number;
  };
}

export interface PricingGroup {
  tabTitle?: string;
  tabCaption?: string;
  key: string;
  label: string;
  description?: string;
  plans: PricingPlan[];
}

/** Style only the numeric tokens; keep localized billing wording verbatim. */
function emphasizePriceNumbers(text: string, className: string) {
  return text.split(/(\d(?:[\d.,\u00a0\u202f]*\d)?)/g).map((part, index) =>
    index % 2 ? (
      <strong key={index} className={className}>
        {part}
      </strong>
    ) : (
      part
    )
  );
}

export function PricingTable({
  groups,
  onCheckout,
  recommendedTier,
  selectedPlanId,
  valueLabel,
  showAllGroups = false,
  enhancedLayout = false,
}: {
  groups: PricingGroup[];
  onCheckout?: (plan: PricingPlan) => void;
  recommendedTier?: string;
  selectedPlanId?: string;
  valueLabel?: string;
  showAllGroups?: boolean;
  enhancedLayout?: boolean;
}) {
  const [activeGroup, setActiveGroup] = useState(groups[0]?.key || '');
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [levels, setLevels] = useState<Record<string, number>>({});
  const [pack, setPack] = useState(1);
  const [pages, setPages] = useState<Record<string, number>>({});
  const selectedGroupKey = selectedPlanId
    ? groups.find((group) =>
        group.plans.some(
          (plan) =>
            plan.id === selectedPlanId ||
            plan.alternatives?.some((item) => item.id === selectedPlanId)
        )
      )?.key
    : undefined;
  useEffect(() => {
    if (selectedGroupKey) setActiveGroup(selectedGroupKey);
    const packs = groups.find((group) => group.key === 'credit-packs');
    const packIndex =
      packs?.plans.findIndex((plan) => plan.id === selectedPlanId) ?? -1;
    if (packIndex >= 0) setPack(packIndex);
    for (const group of groups)
      for (const plan of group.plans) {
        const tier =
          plan.alternatives?.findIndex((item) => item.id === selectedPlanId) ??
          -1;
        if (tier >= 0)
          setLevels((current) => ({ ...current, [plan.id]: tier + 1 }));
      }
  }, [selectedGroupKey, selectedPlanId]);
  useEffect(() => setHydrated(true), []);
  const enhanced = enhancedLayout && hydrated;
  const locale = getLocale();
  const reference = usePriceReference();
  const creditText = (count: number) =>
    `${count.toLocaleString(locale)} ${m['growth.rewards.credit_unit']()}`;
  const showCard = (key: string, index: number) => {
    const group = document.querySelector(`[data-nov-price-grid="${key}"]`);
    const card = group?.children[index] as HTMLElement | undefined;
    if (group && card)
      group.scrollTo({
        left: card.offsetLeft - (group.clientWidth - card.clientWidth) / 2,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      });
  };

  const currentGroup = groups.find((g) => g.key === activeGroup) || groups[0];
  // Keep plan details in SSR HTML; billing choices only change visibility.
  const visibleGroups = groups;

  const checkoutMutation = useMutation({
    mutationFn: (plan: PricingPlan) =>
      apiPost<{ checkout_url?: string }>('/api/payment/checkout', {
        product_id: plan.productId,
        product_name: plan.productName || plan.name,
        plan_name: plan.plan?.name || plan.name,
        price: plan.priceInCents,
        currency: plan.currency || 'usd',
        type: plan.plan ? 'subscription' : 'one-time',
        description: plan.name,
        plan: plan.plan,
        credits: plan.credits,
        credits_valid_days: plan.creditsValidDays,
        payment_provider: plan.paymentProvider || 'stripe',
      }),
    onSuccess: (data) => {
      if (data?.checkout_url) {
        window.location.href = data.checkout_url;
      }
    },
    onSettled: () => {
      setLoadingId(null);
    },
  });

  function handleCheckout(plan: PricingPlan) {
    if (onCheckout) {
      onCheckout(plan);
      return;
    }

    if (!plan.productId || !plan.priceInCents) return;

    setLoadingId(plan.id);
    checkoutMutation.mutate(plan);
  }

  return (
    <div className="seedream-pricing-cards space-y-7 sm:space-y-10">
      {/* Group tabs — pill toggle */}
      {groups.length > 1 && !showAllGroups && (
        <div className="flex justify-center">
          <div
            data-group-count={groups.length}
            className={cn(
              'border-border bg-muted/40 grid w-full grid-cols-2 items-stretch gap-1 rounded-2xl border p-1 sm:inline-flex sm:w-auto sm:max-w-full sm:items-center sm:gap-0 sm:overflow-x-auto sm:rounded-full',
              enhancedLayout && 'nov-price-tabs pricing-method-tabs'
            )}
          >
            {groups.map((group) => (
              <button
                key={group.key}
                type="button"
                aria-pressed={activeGroup === group.key}
                onClick={(event) => {
                  setActiveGroup(group.key);
                  setPages((previous) => ({ ...previous, [group.key]: 0 }));
                  if (enhanced)
                    event.currentTarget.scrollIntoView({
                      block: 'nearest',
                      inline: 'nearest',
                    });
                }}
                className={cn(
                  'min-h-11 min-w-0 rounded-xl px-3 py-2 text-sm leading-snug font-medium whitespace-normal transition-colors sm:min-h-10 sm:shrink-0 sm:rounded-full sm:px-5 sm:py-1.5 sm:whitespace-nowrap',
                  activeGroup === group.key
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {group.tabTitle ? (
                  <>
                    <span className="pricing-method-title">
                      <Check
                        size={13}
                        aria-hidden="true"
                        className="pricing-method-check"
                      />
                      {group.tabTitle}
                    </span>
                    <span className="pricing-method-caption">
                      {group.tabCaption}
                    </span>
                  </>
                ) : (
                  group.label
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {visibleGroups.map((group) => (
        <div
          key={group.key}
          hidden={!showAllGroups && currentGroup?.key !== group.key}
          data-billing-group={group.key}
          className={cn(
            'space-y-5 sm:space-y-7',
            enhancedLayout &&
              group.key !== 'prepaid-monthly' &&
              'nov-price-group'
          )}
        >
          {group.description && (
            <p className="pricing-method-note text-muted-foreground mx-auto max-w-2xl text-center text-sm leading-relaxed">
              {group.description}
            </p>
          )}
          {showAllGroups && (
            <h3 className="text-foreground text-center text-xl font-semibold tracking-tight sm:text-2xl">
              {group.label}
            </h3>
          )}
          {/* Plans grid */}
          <div
            data-nov-price-grid={enhanced ? group.key : undefined}
            onScroll={
              enhanced && ['monthly', 'yearly'].includes(group.key)
                ? (event) => {
                    const grid = event.currentTarget;
                    const center =
                      grid.getBoundingClientRect().left + grid.clientWidth / 2;
                    const distances = [...grid.children].map((card) => {
                      const r = card.getBoundingClientRect();
                      return Math.abs(r.left + r.width / 2 - center);
                    });
                    const index = distances.indexOf(Math.min(...distances));
                    if (index >= 0)
                      setPages((previous) =>
                        previous[group.key] === index
                          ? previous
                          : { ...previous, [group.key]: index }
                      );
                  }
                : undefined
            }
            className={cn(
              'mx-auto grid snap-x snap-mandatory auto-cols-[88%] grid-flow-col gap-3 overflow-x-auto px-1 pb-4 [scrollbar-width:none] sm:snap-none sm:auto-cols-auto sm:grid-flow-row sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden',
              group.plans.length === 2
                ? 'max-w-3xl sm:grid-cols-2'
                : group.plans.length === 3
                  ? 'max-w-5xl sm:grid-cols-2 lg:grid-cols-3'
                  : 'max-w-6xl sm:grid-cols-2 lg:grid-cols-4'
            )}
          >
            {group.plans.map((basePlan, cardIndex) => {
              const packs =
                enhanced &&
                group.key === 'credit-packs' &&
                group.plans.length === 3;
              const choices = enhanced ? basePlan.alternatives : undefined;
              const selectedTier = levels[basePlan.id] || 0;
              const plan =
                packs && cardIndex === 1
                  ? group.plans[pack]
                  : (choices?.[selectedTier - 1] ?? basePlan);
              const credits = plan.credits ?? 0;
              const formatAmount = reference.format;
              const amount = plan.priceInCents;
              const displayedPrice =
                amount === undefined ? plan.price : formatAmount(amount);
              const firstPaymentOffer =
                plan.promotionLabel && plan.originalPrice
                  ? {
                      label: plan.promotionLabel,
                      comparison: plan.listPriceInCents
                        ? formatAmount(plan.listPriceInCents)
                        : plan.originalPrice,
                    }
                  : null;
              const monthlyTotal = plan.annualMonthlyTotalInCents;
              const annualPercent =
                monthlyTotal && amount && monthlyTotal > amount
                  ? Math.round((1 - amount / monthlyTotal) * 1000) / 10
                  : 0;
              const annualOffer =
                !firstPaymentOffer && monthlyTotal && annualPercent > 0
                  ? {
                      label: m['landing.pricing.save_percent']({
                        percent: annualPercent.toLocaleString(locale),
                      }),
                      comparison: formatAmount(monthlyTotal),
                    }
                  : null;
              const savings = firstPaymentOffer ?? annualOffer;
              const isRecommended = Boolean(
                recommendedTier && plan.id.startsWith(recommendedTier)
              );
              const perImage =
                plan.priceInCents && plan.credits
                  ? plan.priceInCents / (plan.credits / 5) / 100
                  : null;
              return (
                <div
                  key={basePlan.id}
                  data-plan-tone={cardIndex % 3}
                  data-plan-featured={Boolean(isRecommended || plan.featured)}
                  data-nov-pack-hidden={(packs && cardIndex !== 1) || undefined}
                  data-nov-popular={
                    (enhanced &&
                      group.key !== 'prepaid-monthly' &&
                      plan.featured) ||
                    undefined
                  }
                  className={cn(
                    'seedream-price-card border-border relative flex min-w-0 snap-center flex-col rounded-[1.5rem] border p-6 transition-all sm:rounded-2xl sm:p-8',
                    isRecommended || plan.featured
                      ? 'bg-card ring-foreground/10 shadow-md ring-1'
                      : 'bg-background hover:border-foreground/30',
                    selectedPlanId === plan.id &&
                      'ring-primary border-primary shadow-primary/10 shadow-lg ring-2'
                  )}
                >
                  <div
                    data-tour={plan.featured ? 'subscription-plan' : undefined}
                  >
                    {/* Plan name */}
                    <div
                      className="membership-plan-heading seedream-price-heading"
                      data-pricing-family={
                        group.key === 'credit-packs'
                          ? 'credit_pack'
                          : 'membership'
                      }
                    >
                      {plan.name && (
                        <p className="seedream-price-name text-foreground text-sm font-medium">
                          <span
                            className="seedream-price-icon"
                            aria-hidden="true"
                          >
                            {cardIndex % 3 === 0 ? (
                              <Sparkles size={20} />
                            ) : cardIndex % 3 === 1 ? (
                              <Palette size={20} />
                            ) : (
                              <Crown size={20} />
                            )}
                          </span>
                          {plan.name}
                        </p>
                      )}
                      {(plan.badge || isRecommended) && (
                        <span
                          className={cn(
                            'ms-auto rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase',
                            isRecommended
                              ? 'bg-emerald-700 text-white'
                              : enhanced &&
                                  !plan.featured &&
                                  group.key !== 'prepaid-monthly'
                                ? 'bg-amber-200 text-amber-950'
                                : 'bg-primary text-primary-foreground'
                          )}
                        >
                          {isRecommended
                            ? m['landing.pricing.recommended']()
                            : plan.badge}
                        </span>
                      )}
                    </div>

                    {/* Price */}
                    <div className="seedream-price-line mb-2">
                      <span
                        key={displayedPrice}
                        data-reference-currency={reference.currency}
                        data-nov-price={
                          (enhanced && group.key !== 'prepaid-monthly') ||
                          undefined
                        }
                        className="seedream-price-amount text-primary font-serif text-4xl font-semibold tracking-tight break-words tabular-nums sm:text-5xl"
                      >
                        <FitPrice>{displayedPrice}</FitPrice>
                      </span>
                      {plan.currency &&
                        plan.currency.toLowerCase() !== 'usd' && (
                          <span className="text-muted-foreground text-sm font-medium">
                            {plan.currency.toUpperCase()}
                          </span>
                        )}
                      {plan.interval && (
                        <span
                          data-price-period
                          className="seedream-price-period"
                        >
                          /{plan.interval}
                        </span>
                      )}
                    </div>
                    {amount !== undefined && (
                      <p
                        className="text-muted-foreground mb-2 text-xs leading-5"
                        data-usd-settlement
                      >
                        {reference.local ? `${reference.usd(amount)} · ` : ''}
                        {m['price_reference.usd_settlement']()}
                      </p>
                    )}
                    {savings && (
                      <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-muted-foreground text-sm">
                          {firstPaymentOffer
                            ? m['landing.pricing.original_price']()
                            : m['landing.pricing.monthly_total']()}{' '}
                          <s className="pricing-original-price font-medium whitespace-nowrap tabular-nums">
                            {emphasizePriceNumbers(
                              savings.comparison,
                              'pricing-original-number'
                            )}
                          </s>
                        </span>
                        <span
                          className={
                            firstPaymentOffer
                              ? 'membership-discount-badge'
                              : 'nov-year-saving'
                          }
                        >
                          {savings.label}
                        </span>
                      </div>
                    )}

                    {/* Description */}
                    {plan.description && (
                      <p className="seedream-price-description text-muted-foreground mb-3 text-sm">
                        {plan.description}
                      </p>
                    )}
                    {plan.billingNote && (
                      <p
                        className={
                          plan.billingCompact
                            ? 'membership-billing-line'
                            : 'bg-muted text-foreground mb-8 rounded-lg px-3 py-2 text-xs leading-5'
                        }
                      >
                        {plan.billingCompact
                          ? emphasizePriceNumbers(
                              plan.billingNote,
                              'pricing-renewal-number'
                            )
                          : plan.billingNote}
                      </p>
                    )}
                    {(choices || (packs && cardIndex === 1)) && (
                      <CreditRange
                        max={choices?.length ?? group.plans.length - 1}
                        value={packs ? pack : selectedTier}
                        currentLabel={creditText(credits)}
                        label={`${plan.name}: ${m['pricing.range.label']()}`}
                        hint={m['pricing.range.hint']()}
                        help={m['pricing.range.help']()}
                        valueText={`${creditText(credits)}, ${displayedPrice}${plan.interval ? ` / ${plan.interval}` : ''}`}
                        onValueChange={(index) => {
                          if (packs) setPack(index);
                          else
                            setLevels((current) => ({
                              ...current,
                              [basePlan.id]: index,
                            }));
                        }}
                        ticks={(packs
                          ? group.plans.map((item) => item.credits || 0)
                          : [
                              basePlan.credits || 0,
                              ...(choices ?? []).map(
                                (item) => item.credits ?? 0
                              ),
                            ]
                        ).map((amount) => amount.toLocaleString(locale))}
                      />
                    )}
                    {perImage !== null && valueLabel ? (
                      <p className="text-primary mb-5 text-sm font-semibold">
                        {valueLabel.replace(
                          '{price}',
                          reference.format(perImage * 100)
                        )}
                      </p>
                    ) : null}
                  </div>

                  {/* CTA — full-width pill */}
                  <Button
                    data-tour={
                      plan.featured ? 'subscription-checkout' : undefined
                    }
                    variant="default"
                    className="seedream-price-cta h-10 w-full rounded-full text-sm font-medium"
                    onClick={() => handleCheckout(plan)}
                    disabled={loadingId === plan.id}
                  >
                    {loadingId === plan.id
                      ? m['common.pricing.processing']()
                      : plan.buttonText || m['common.pricing.get_started']()}
                    <ArrowRight size={17} aria-hidden="true" />
                  </Button>

                  {/* Features */}
                  <ul className="seedream-price-features mt-6 space-y-3 sm:mt-8">
                    {plan.features.map((feature, i) => {
                      const isObj = typeof feature !== 'string';
                      const Icon: IconComponent =
                        (isObj && feature.icon) || Check;
                      const label = isObj ? feature.label : feature;
                      return (
                        <li
                          key={i}
                          className="flex items-center gap-2.5 text-sm"
                        >
                          <Icon className="text-muted-foreground size-4 shrink-0" />
                          <span className="text-foreground/90">{label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
          {enhanced && ['monthly', 'yearly'].includes(group.key) && (
            <div className="nov-pricing-pager">
              <button
                type="button"
                aria-label={m['homepage_showcase.previous']()}
                disabled={!pages[group.key]}
                onClick={() => showCard(group.key, (pages[group.key] || 0) - 1)}
              >
                <ChevronLeft size={18} aria-hidden />
              </button>
              {group.plans.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className="nov-page-dot"
                  aria-label={item.name}
                  aria-current={(pages[group.key] || 0) === index || undefined}
                  onClick={() => showCard(group.key, index)}
                />
              ))}
              <span>
                {(pages[group.key] || 0) + 1} / {group.plans.length}
              </span>
              <button
                type="button"
                aria-label={m['homepage_showcase.next']()}
                disabled={(pages[group.key] || 0) === group.plans.length - 1}
                onClick={() => showCard(group.key, (pages[group.key] || 0) + 1)}
              >
                <ChevronRight size={18} aria-hidden />
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
