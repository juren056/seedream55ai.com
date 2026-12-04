import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, X } from 'lucide-react';

import { useSession } from '@/core/auth/client';
import { Link } from '@/core/i18n/navigation';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { apiGet, apiPost } from '@/lib/api-client';
import {
  SEEDREAM_IMAGE_PACK,
  SEEDREAM_IMAGE_PACK_LOW_BALANCE,
  type SeedreamImagePackStatus,
} from '@/lib/seedream-image-pack';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { usePublicConfig } from '@/hooks/use-public-config';
import { ReferencePrice } from '@/blocks/price-reference';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';

import '@/styles/seedream-image-pack.css';

const endpoint = '/api/payment/seedream-image-pack';
type OfferSource =
  | 'top_ribbon'
  | 'pricing'
  | 'generator'
  | 'generation_paywall'
  | 'first_image_offer'
  | 'low_balance'
  | 'account_credits';
type OfferPresentation = { source: OfferSource; automatic?: boolean };

const OfferContext = createContext<{
  opened: boolean;
  openOffer: (presentation: OfferPresentation) => void;
}>({ opened: false, openOffer: () => {} });

export function useSeedreamPackOffer() {
  return useContext(OfferContext);
}

export function useSeedreamPackVisibility() {
  const { data } = usePublicConfig();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // A sibling may already have populated the shared query cache while this
  // streamed boundary is still hydrating. Match its SSR entry on first render.
  return !mounted || data?.seedream_image_pack_available !== 'false';
}

export function SeedreamPackOfferProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { data: session, isPending: sessionPending } = useSession();
  const [offer, setOffer] = useState<OfferPresentation>();
  const userId = session?.user.id;
  const status = useSeedreamImagePack(userId, undefined, Boolean(offer));
  const context = useMemo(
    () => ({
      opened: Boolean(offer),
      openOffer: (presentation: OfferPresentation) =>
        setOffer((current) => current ?? presentation),
    }),
    [offer]
  );

  useEffect(() => {
    if (!offer) return;
    trackFunnelEvent('seedream_image_pack_exposed', {
      product_id: SEEDREAM_IMAGE_PACK.id,
      source: offer.source,
      automatic: Boolean(offer.automatic),
    });
  }, [offer]);

  return (
    <OfferContext.Provider value={context}>
      {children}
      {offer && (
        <SeedreamImagePackDialog
          key={userId ?? 'guest'}
          status={status.data}
          source={offer.source}
          loading={sessionPending || Boolean(userId && status.isPending)}
          statusError={status.isError}
          open
          onOpenChange={(open) => {
            if (!open) setOffer(undefined);
          }}
        />
      )}
    </OfferContext.Provider>
  );
}

export function SeedreamPackEntry({
  source,
  onOpen,
}: {
  source: 'top_ribbon' | 'pricing' | 'generator' | 'generation_paywall';
  onOpen?: () => void;
}) {
  const visible = useSeedreamPackVisibility();
  const price = `USD ${(SEEDREAM_IMAGE_PACK.priceInCents / 100).toFixed(2)}`;
  const { openOffer } = useSeedreamPackOffer();
  if (!visible) return null;
  if (source === 'pricing') {
    return (
      <aside className="seedream-pack-pricing-card" data-pack-entry={source}>
        <div className="seedream-pack-pricing-copy">
          <p className="seedream-pack-pricing-title">
            {m['seedream_pack.public_title']()}
          </p>
          <div className="seedream-pack-pricing-value">
            <strong>
              <ReferencePrice cents={SEEDREAM_IMAGE_PACK.priceInCents} />
            </strong>
            <span>{m['seedream_pack.amount']()}</span>
          </div>
          <p className="seedream-pack-pricing-scope">
            {m['seedream_pack.scope']()}
          </p>
        </div>
        <div className="seedream-pack-pricing-gallery" aria-hidden="true">
          {[
            exampleGroups[0].examples[0][0],
            exampleGroups[1].examples[2][0],
            exampleGroups[2].examples[0][0],
          ].map((asset) => (
            <img
              key={asset}
              src={asset}
              width={64}
              height={72}
              decoding="async"
              alt=""
            />
          ))}
        </div>
        <p className="seedream-pack-pricing-condition">
          {m['seedream_pack.unlock']()}
        </p>
        <Button
          className="seedream-pack-pricing-button"
          type="button"
          onClick={() => openOffer({ source })}
        >
          {m['seedream_pack.ribbon_link']()} <ArrowUpRight aria-hidden="true" />
        </Button>
      </aside>
    );
  }
  if (source === 'top_ribbon') {
    return (
      <button
        type="button"
        data-pack-entry={source}
        className="seedream-pack-ribbon-entry"
        onClick={() => openOffer({ source })}
      >
        <span className="seedream-pack-ribbon-price">{price}</span>
        <span className="seedream-pack-ribbon-quantity">
          {m['seedream_pack.ribbon_quantity']()}
        </span>
        <span className="seedream-pack-ribbon-action">
          <span>{m['seedream_pack.ribbon_link']()}</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </span>
      </button>
    );
  }
  if (source === 'generator') {
    return (
      <button
        type="button"
        data-pack-entry={source}
        className="seedream-pack-generator-entry"
        onClick={() => openOffer({ source })}
      >
        {m['seedream_pack.ribbon']({ price })}
        <ArrowUpRight size={14} aria-hidden="true" />
      </button>
    );
  }
  return (
    <aside className="seedream-pack-entry-card" data-pack-entry={source}>
      <div>
        <p className="font-semibold">{m['seedream_pack.ribbon']({ price })}</p>
        <p className="text-sm">{m['seedream_pack.scope']()}</p>
      </div>
      <Button
        type="button"
        onClick={() => {
          onOpen?.();
          openOffer({ source });
        }}
      >
        {m['seedream_pack.ribbon_link']()}
      </Button>
    </aside>
  );
}

export function SeedreamPackLowBalance({
  status,
}: {
  status?: SeedreamImagePackStatus;
}) {
  const { openOffer } = useSeedreamPackOffer();
  if (
    !status?.eligible ||
    status.remainingPurchases === SEEDREAM_IMAGE_PACK.purchaseLimit ||
    status.imagesRemaining > SEEDREAM_IMAGE_PACK_LOW_BALANCE
  )
    return null;
  return (
    <aside className="seedream-pack-entry-card" data-pack-entry="low_balance">
      <div>
        <p className="font-semibold">
          {status.imagesRemaining
            ? m['seedream_pack.one']()
            : m['seedream_pack.empty']()}
        </p>
        {status.available && status.remainingPurchases > 0 && (
          <p className="text-sm">
            {m['seedream_pack.remaining']({ count: status.remainingPurchases })}
          </p>
        )}
      </div>
      {status.available && status.remainingPurchases > 0 ? (
        <Button
          type="button"
          onClick={() => openOffer({ source: 'low_balance' })}
        >
          {m['seedream_pack.top_up']({
            price: `USD ${(SEEDREAM_IMAGE_PACK.priceInCents / 100).toFixed(2)}`,
          })}
        </Button>
      ) : (
        <Link href="/pricing#pricing" className="seedream-pack-regular-link">
          {m['seedream_pack.regular']()}
        </Link>
      )}
    </aside>
  );
}
const exampleGroups = [
  {
    label: m['seedream_pack.group_everyday'],
    examples: [
      [
        '/images/seedream55/scenes/usecase-jewelry-campaign-384.webp',
        m['seedream_pack.product'],
        m['seedream_pack.product_detail'],
      ],
      [
        '/images/seedream55/scenes/capability-bilingual-poster-384.webp',
        m['seedream_pack.poster'],
        m['seedream_pack.poster_detail'],
      ],
      [
        '/images/seedream55/case-social-384.webp',
        m['seedream_pack.social'],
        m['seedream_pack.social_detail'],
      ],
      [
        '/images/seedream55/scenes/feature-sketch-interior-384.webp',
        m['seedream_pack.interior'],
        m['seedream_pack.interior_detail'],
      ],
    ],
  },
  {
    label: m['seedream_pack.group_niche'],
    examples: [
      [
        '/images/seedream55/case-character-384.webp',
        m['seedream_pack.character'],
        m['seedream_pack.character_detail'],
      ],
      [
        '/images/seedream55/scenes/preview-forest-whale-384.webp',
        m['seedream_pack.story'],
        m['seedream_pack.story_detail'],
      ],
      [
        '/imgs/keyword/pixel-art-example.webp',
        m['seedream_pack.pixel'],
        m['seedream_pack.pixel_detail'],
      ],
      [
        '/images/seedream55/scenes/preview-photo-figurine-20261026-384.webp',
        m['seedream_pack.figure'],
        m['seedream_pack.figure_detail'],
      ],
      [
        '/images/seedream55/prompt-briefs/plant.svg',
        m['seedream_pack.science'],
        m['seedream_pack.science_detail'],
      ],
    ],
  },
  {
    label: m['seedream_pack.group_surreal'],
    examples: [
      [
        '/images/seedream55/scenes/preview-floating-city-384.webp',
        m['seedream_pack.floating_world'],
        m['seedream_pack.floating_world_detail'],
      ],
      [
        '/images/seedream55/scenes/capability-pet-astronaut-384.webp',
        m['seedream_pack.space_pet'],
        m['seedream_pack.space_pet_detail'],
      ],
      [
        '/prompts/upward-waterfall-poster.jpg',
        m['seedream_pack.impossible'],
        m['seedream_pack.impossible_detail'],
      ],
      [
        '/prompts/mechanical-hummingbird-poster.jpg',
        m['seedream_pack.machine'],
        m['seedream_pack.machine_detail'],
      ],
    ],
  },
] as const;

export function useSeedreamImagePack(
  userId?: string,
  taskId?: string | null,
  enabled = true
) {
  return useQuery({
    queryKey: ['seedream-image-pack', userId, taskId ?? null],
    queryFn: () =>
      apiGet<SeedreamImagePackStatus>(
        taskId ? `${endpoint}?taskId=${encodeURIComponent(taskId)}` : endpoint
      ),
    enabled: Boolean(userId) && enabled,
    retry: 1,
  });
}

export function claimSeedreamImagePack(taskId: string) {
  return apiPost<SeedreamImagePackStatus & { shown: boolean }>(
    `${endpoint}?showForTask=${encodeURIComponent(taskId)}`,
    {}
  );
}

export function SeedreamImagePackDialog({
  status,
  open,
  onOpenChange,
  source,
  loading,
  statusError,
}: {
  status?: SeedreamImagePackStatus;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: OfferSource;
  loading?: boolean;
  statusError?: boolean;
}) {
  const [selection, select] = useState({ group: 0, example: 0 });
  const { examples } = exampleGroups[selection.group];
  const [image, label, detail] = examples[selection.example];
  const client = useQueryClient();
  const [latest, setLatest] = useState<SeedreamImagePackStatus>();
  const current = latest ?? status;
  const fromFirstImage = source === 'first_image_offer';
  const purchase = useMutation({
    mutationFn: () =>
      apiPost<SeedreamImagePackStatus & { checkoutUrl: string | null }>(
        `${endpoint}?locale=${getLocale()}`,
        {}
      ),
    onSuccess: ({ checkoutUrl, ...result }) => {
      setLatest(result);
      if (checkoutUrl) {
        trackFunnelEvent('checkout_session_created', {
          product_id: SEEDREAM_IMAGE_PACK.id,
          source,
        });
        window.location.assign(checkoutUrl);
        return;
      }
      void client.invalidateQueries({ queryKey: ['seedream-image-pack'] });
      void client.invalidateQueries({ queryKey: ['user-credits'] });
    },
  });
  const remaining = current?.remainingPurchases ?? 0;
  const buyLabel = current?.checkoutPending
    ? m['seedream_pack.resume']()
    : m['seedream_pack.buy']();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="seedream-pack-dialog">
        <DialogClose
          aria-label={m['seedream_pack.close']()}
          className="seedream-pack-close"
        >
          <X aria-hidden="true" size={19} />
        </DialogClose>
        <div className="seedream-pack-copy">
          <DialogTitle className="seedream-pack-title">
            {fromFirstImage
              ? m['seedream_pack.first']()
              : source === 'low_balance'
                ? m['seedream_pack.low_title']()
                : m['seedream_pack.public_title']()}
          </DialogTitle>
          <DialogDescription className="seedream-pack-description">
            {m['seedream_pack.title']()}
            <span>{m['seedream_pack.intro']()}</span>
          </DialogDescription>
          <div className="seedream-pack-price">
            <strong>
              <ReferencePrice cents={SEEDREAM_IMAGE_PACK.priceInCents} />
            </strong>
            <span>{m['seedream_pack.amount']()}</span>
          </div>
          <p className="seedream-pack-terms">{m['seedream_pack.terms']()}</p>
          {loading ? (
            <p role="status">{m['seedream_pack.loading']()}</p>
          ) : !current?.eligible && !statusError ? (
            <>
              <Link
                href="/#tool-generator"
                className="seedream-pack-buy seedream-pack-action-link"
                onClick={() => onOpenChange(false)}
              >
                {m['seedream_pack.first_cta']()}{' '}
                <ArrowUpRight aria-hidden="true" />
              </Link>
              <p className="seedream-pack-remaining">
                {m['seedream_pack.unlock']()}
              </p>
            </>
          ) : current?.available && remaining > 0 ? (
            <Button
              className="seedream-pack-buy"
              disabled={
                purchase.isPending || Boolean(purchase.data?.checkoutUrl)
              }
              onClick={() => {
                trackFunnelEvent('checkout_started', {
                  product_id: SEEDREAM_IMAGE_PACK.id,
                  source,
                });
                purchase.mutate();
              }}
            >
              {purchase.isPending ? m['seedream_pack.busy']() : buyLabel}
              {!purchase.isPending && <ArrowUpRight aria-hidden="true" />}
            </Button>
          ) : (
            <Link
              href="/pricing#pricing"
              className="seedream-pack-buy seedream-pack-action-link"
              onClick={() => onOpenChange(false)}
            >
              {m['seedream_pack.other_packs']()}{' '}
              <ArrowUpRight aria-hidden="true" />
            </Link>
          )}
          {!loading && current?.eligible && current.available && (
            <p className="seedream-pack-remaining" aria-live="polite">
              {remaining
                ? m['seedream_pack.remaining']({ count: remaining })
                : m['seedream_pack.limit']()}
            </p>
          )}
          {(purchase.isError ||
            statusError ||
            (current && !current.available) ||
            (purchase.isSuccess &&
              !purchase.data.checkoutUrl &&
              current?.checkoutPending)) && (
            <p className="seedream-pack-error" role="alert">
              {m['seedream_pack.error']()}
            </p>
          )}
          {fromFirstImage && (
            <DialogClose className="seedream-pack-back">
              {m['seedream_pack.back']()}
            </DialogClose>
          )}
        </div>
        <section
          className="seedream-pack-gallery"
          aria-label={m['seedream_pack.ideas']()}
        >
          <figure className="seedream-pack-example">
            <img key={image} src={image} width={384} height={256} alt="" />
            <figcaption>
              <small>{m['seedream_pack.examples']()}</small>
              <strong>{label()}</strong>
              <span>{detail()}</span>
            </figcaption>
          </figure>
          <div
            className="seedream-pack-groups"
            role="group"
            aria-label={m['seedream_pack.ideas']()}
          >
            {exampleGroups.map(({ label }, group) => (
              <button
                key={group}
                type="button"
                aria-pressed={selection.group === group}
                onClick={() => select({ group, example: 0 })}
              >
                {label()}
              </button>
            ))}
          </div>
          <div className="seedream-pack-choices">
            {examples.map(([asset, title], index) => (
              <button
                key={asset}
                type="button"
                aria-pressed={selection.example === index}
                onClick={() =>
                  select({ group: selection.group, example: index })
                }
              >
                <img src={asset} width={36} height={36} alt="" />
                <span>{title()}</span>
              </button>
            ))}
          </div>
        </section>
      </DialogContent>
    </Dialog>
  );
}

export function SeedreamImagePackAccount({ userId }: { userId?: string }) {
  const price = `USD ${(SEEDREAM_IMAGE_PACK.priceInCents / 100).toFixed(2)}`;
  const { openOffer } = useSeedreamPackOffer();
  const query = useSeedreamImagePack(userId);
  const status = query.data;
  if (!status?.eligible || (!status.imagesRemaining && !status.available))
    return null;
  const buyable = status.available && status.remainingPurchases > 0;
  const low =
    status.remainingPurchases < SEEDREAM_IMAGE_PACK.purchaseLimit &&
    status.imagesRemaining <= SEEDREAM_IMAGE_PACK_LOW_BALANCE;
  return (
    <section
      className="seedream-pack-account"
      aria-label={m['seedream_pack.account']()}
    >
      <div>
        <h2>{m['seedream_pack.account']()}</h2>
        <p>{m['seedream_pack.balance']({ count: status.imagesRemaining })}</p>
        {status.available && (
          <p>
            {buyable
              ? m['seedream_pack.remaining']({
                  count: status.remainingPurchases,
                })
              : m['seedream_pack.limit']()}
          </p>
        )}
      </div>
      <div className="seedream-pack-account-actions">
        {status.imagesRemaining > 0 && (
          <Link href="/seedream-5-5-pro" className="banana-account-secondary">
            {m['seedream_pack.create']()}
          </Link>
        )}
        {buyable && (
          <Button onClick={() => openOffer({ source: 'account_credits' })}>
            {low
              ? m['seedream_pack.top_up']({ price })
              : `${m['seedream_pack.view']()} · ${price}`}
          </Button>
        )}
        {low && !buyable && (
          <Link href="/pricing#pricing" className="banana-account-secondary">
            {m['seedream_pack.regular']()}
          </Link>
        )}
      </div>
    </section>
  );
}
