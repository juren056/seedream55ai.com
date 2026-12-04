import { useEffect, useRef } from 'react';

import { Link } from '@/core/i18n/navigation';
import { pricingCatalog } from '@/config/pricing';
import { DEFAULT_IMAGE_QUOTES } from '@/config/product-facts';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { CurrencyNotice, ReferencePrice } from '@/blocks/price-reference';

const pack = pricingCatalog.credits_boost;

export function MiniPackPurchase({
  placement,
}: {
  placement: 'pricing' | 'first_image';
}) {
  const card = useRef<HTMLElement>(null);
  const viewed = useRef(false);

  useEffect(() => {
    const element = card.current;
    if (
      !element ||
      viewed.current ||
      typeof IntersectionObserver === 'undefined'
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          !entry.isIntersecting ||
          entry.intersectionRatio < 0.5 ||
          viewed.current
        )
          return;
        viewed.current = true;
        trackFunnelEvent('mini_pack_exposed', {
          product_id: pack.productId,
          source: placement,
        });
        observer.disconnect();
      },
      { threshold: 0.5 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [placement]);

  const price = new Intl.NumberFormat(getLocale(), {
    style: 'currency',
    currency: pack.currency,
    currencyDisplay: 'code',
  }).format(pack.priceInCents / 100);
  const images = Math.floor(pack.credits / DEFAULT_IMAGE_QUOTES.credits);

  return (
    <aside
      ref={card}
      aria-label={m['landing.pricing.pack_boost']()}
      data-mini-pack={placement}
      className="border-primary/35 bg-card/80 mx-auto mb-6 flex w-full max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border px-4 py-3 sm:px-5"
    >
      <div className="min-w-0 space-y-1">
        <p className="text-foreground text-base font-semibold">
          {placement === 'first_image'
            ? m['mini_pack.after_success']()
            : m['landing.pricing.pack_boost']()}
        </p>
        <p className="text-muted-foreground text-sm">
          {m['mini_pack.details']({ credits: pack.credits, images })}
        </p>
        {placement === 'pricing' && (
          <>
            <ReferencePrice cents={pack.priceInCents} compact />
            <CurrencyNotice />
          </>
        )}
      </div>
      <Link
        href={`/checkout?product=${pack.productId}`}
        className="bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-offset-2"
        onClick={() =>
          trackFunnelEvent('credit_pack_clicked', {
            product_id: pack.productId,
            source: placement,
          })
        }
      >
        {m['mini_pack.buy']({ price })}
      </Link>
    </aside>
  );
}
