import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronsLeft,
  ChevronsRight,
  LoaderCircle,
  PenLine,
  Sparkles,
} from 'lucide-react';

import { useSession } from '@/core/auth/client';
import {
  HOMEPAGE_EXAMPLES,
  homepageExampleSelection,
  homepageImage,
} from '@/config/homepage-examples';
import { PROMPT_LIBRARY_MANIFEST } from '@/config/prompt-library-manifest';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { apiGet } from '@/lib/api-client';
import { prepareBananaGenerator } from '@/lib/banana-generator-navigation';
import {
  canShowCreationNudge,
  CREATION_NUDGE_DELAY_MS,
  CREATION_NUDGE_STORAGE_KEY,
} from '@/lib/creation-nudge-policy';
import {
  CREATOR_REWARDS_AUTO_EVENT,
  CREATOR_REWARDS_OPEN_EVENT,
} from '@/lib/creator-rewards';
import {
  wrapShowcaseIndex,
  type CommunityShowcaseItem,
  type HomepageShowcaseCatalog,
} from '@/lib/homepage-showcase';
import { promptHandoff, type PromptCatalog } from '@/lib/prompt-library';
import { neutralPromptCopy } from '@/lib/public-brand';
import { toast } from '@/lib/toast';
import { m } from '@/paraglide/messages.js';
import { useEdgeCarousel } from '@/hooks/use-edge-carousel';
import { usePublicConfig } from '@/hooks/use-public-config';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';

import '@/styles/creation-nudge.css';

const NUDGE_HOLD_MS = 1_600;
const NUDGE_MOVE_MS = 650;
const NUDGE_EXAMPLE_IDS = [
  'preview-photo-figurine-20261026',
  'preview-pet-explorer-20261026',
  'preview-sketch-interior-20261026',
  'preview-photo-restoration-20261026',
] as const;

type OriginalNudgeItem = {
  id: string;
  title: string;
  image: string;
  width: number;
  height: number;
  kind: 'original';
  example: (typeof HOMEPAGE_EXAMPLES)[number];
};

type NudgeItem = OriginalNudgeItem | CommunityShowcaseItem;

export function CreationNudge() {
  const { data: session, isPending: sessionPending } = useSession();
  const rewardsConfig = usePublicConfig();
  const [open, setOpen] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [preparingId, setPreparingId] = useState<string | null>(null);
  const [brokenIds, setBrokenIds] = useState<Set<string>>(() => new Set());
  const shownRef = useRef(false);
  const interactedRef = useRef(false);
  const deadlineRef = useRef<number | null>(null);
  const measuredEdges = useRef(new Set<-1 | 1>());
  const dialogRef = useRef<HTMLDivElement>(null);
  const examples = NUDGE_EXAMPLE_IDS.map((id) =>
    HOMEPAGE_EXAMPLES.find((example) => example.id === id)
  ).filter(
    (example): example is (typeof HOMEPAGE_EXAMPLES)[number] => !!example
  );
  const labels: Record<(typeof NUDGE_EXAMPLE_IDS)[number], string> = {
    'preview-photo-figurine-20261026': m['banana.example_product'](),
    'preview-pet-explorer-20261026': m['banana.example_character'](),
    'preview-sketch-interior-20261026': m['banana.example_text'](),
    'preview-photo-restoration-20261026': m['banana.example_social'](),
  };
  const originalItems: OriginalNudgeItem[] = examples.map((example) => ({
    id: `original-${example.id}`,
    title: labels[example.id as (typeof NUDGE_EXAMPLE_IDS)[number]],
    image: homepageImage(example.imageId),
    width: 480,
    height: 270,
    kind: 'original',
    example,
  }));

  const showcaseQuery = useQuery({
    queryKey: ['homepage-showcase', PROMPT_LIBRARY_MANIFEST.revision],
    queryFn: () =>
      apiGet<HomepageShowcaseCatalog>(
        `/data/homepage-showcase-v1.json?v=${PROMPT_LIBRARY_MANIFEST.revision}`
      ),
    enabled: open,
    staleTime: Infinity,
    retry: 1,
  });
  const promptCatalogQuery = useQuery({
    queryKey: ['community-prompt-library', PROMPT_LIBRARY_MANIFEST.revision],
    queryFn: () =>
      apiGet<PromptCatalog>(
        `/data/prompt-library-v1.json?v=${PROMPT_LIBRARY_MANIFEST.revision}`
      ),
    enabled: false,
    staleTime: Infinity,
    retry: 1,
  });
  const items: NudgeItem[] = [
    ...originalItems,
    ...(showcaseQuery.data?.items || []),
  ].filter((item) => !brokenIds.has(item.id));
  const carousel = useEdgeCarousel({
    itemCount: items.length,
    enabled: open && pageVisible,
    paused: !!preparingId,
    hovered: hoveredKey !== null,
    reducedMotion,
    normalHoldMs: NUDGE_HOLD_MS,
    normalMoveMs: NUDGE_MOVE_MS,
  });
  const {
    activeIndex,
    moveDirection,
    edgeDirection,
    edgeIntensity,
    edgeActive,
    motionDuration,
    move,
  } = carousel;
  const safeIndex = items.length
    ? wrapShowcaseIndex(activeIndex, items.length)
    : 0;
  const activeItem = items[safeIndex];

  useEffect(() => {
    if (edgeDirection === 0 || measuredEdges.current.has(edgeDirection)) return;
    measuredEdges.current.add(edgeDirection);
    trackFunnelEvent('carousel_edge_accelerated', {
      source: 'homepage_nudge',
      direction: edgeDirection === -1 ? 'left' : 'right',
      intensity: edgeIntensity,
    });
  }, [edgeDirection, edgeIntensity]);

  useEffect(() => {
    deadlineRef.current ??= Date.now() + CREATION_NUDGE_DELAY_MS;
    let delayElapsed = false;
    const onInteraction = (event: Event) => {
      if (
        event.target instanceof Element &&
        event.target.closest('.banana-generator')
      )
        interactedRef.current = true;
    };
    const maybeShow = () => {
      if (
        !delayElapsed ||
        document.visibilityState !== 'visible' ||
        shownRef.current ||
        interactedRef.current ||
        sessionPending ||
        (!session?.user && !rewardsConfig.isSuccess) ||
        document.querySelector('[role="dialog"]:not([data-closed])') ||
        window.innerWidth < 768
      ) {
        return;
      }
      try {
        if (
          !canShowCreationNudge(
            localStorage.getItem(CREATION_NUDGE_STORAGE_KEY)
          )
        )
          return;
        const raw = sessionStorage.getItem('nano-site:draft:v2');
        if (raw && JSON.parse(raw)?.prompt?.trim()) return;
        localStorage.setItem(CREATION_NUDGE_STORAGE_KEY, String(Date.now()));
      } catch {
        // Suppress automatic interruptions when persistence is unavailable.
        return;
      }
      shownRef.current = true;
      if (!session?.user) {
        const request = new Event(CREATOR_REWARDS_AUTO_EVENT, {
          cancelable: true,
        });
        window.dispatchEvent(request);
        if (request.defaultPrevented) return;
        // No ready reward surface: fail closed instead of opening two prompts.
        return;
      }
      setOpen(true);
      trackFunnelEvent('creation_nudge_shown', { source: 'homepage_nudge' });
    };
    const timer = window.setTimeout(
      () => {
        delayElapsed = true;
        maybeShow();
      },
      Math.max(0, deadlineRef.current - Date.now())
    );
    document.addEventListener('visibilitychange', maybeShow);
    document.addEventListener('pointerdown', onInteraction, true);
    document.addEventListener('focusin', onInteraction, true);
    const onRewardsOpen = () => {
      interactedRef.current = true;
      setOpen(false);
    };
    window.addEventListener(CREATOR_REWARDS_OPEN_EVENT, onRewardsOpen);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', maybeShow);
      document.removeEventListener('pointerdown', onInteraction, true);
      document.removeEventListener('focusin', onInteraction, true);
      window.removeEventListener(CREATOR_REWARDS_OPEN_EVENT, onRewardsOpen);
    };
  }, [sessionPending, session?.user, rewardsConfig.isSuccess]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReducedMotion(media.matches);
    const updateVisibility = () => setPageVisible(!document.hidden);
    updateMotion();
    updateVisibility();
    media.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      media.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  function startWithOriginal(item: OriginalNudgeItem) {
    setOpen(false);
    prepareBananaGenerator(homepageExampleSelection(item.example));
    trackFunnelEvent('creation_example_selected', {
      source: 'homepage_nudge',
      example: item.example.id,
    });
  }

  async function startWithItem(item: NudgeItem) {
    if (preparingId) return;
    if (item.kind === 'original') {
      startWithOriginal(item);
      return;
    }

    setPreparingId(item.id);
    const result = await promptCatalogQuery.refetch();
    const prompt = result.data?.items.find((entry) => entry.id === item.id);
    setPreparingId(null);
    if (!prompt) {
      toast.error(m['prompt_library.error']());
      return;
    }
    const handoff = promptHandoff(
      { ...prompt, prompt: neutralPromptCopy(prompt.prompt) },
      true
    );
    setOpen(false);
    prepareBananaGenerator({
      model: handoff.model,
      mode: handoff.operation,
      prompt: handoff.prompt,
      aspectRatio: handoff.aspectRatio,
      resolution: handoff.resolution,
      outputCount: handoff.outputCount,
      imageUrls: handoff.imageUrls,
    });
    trackFunnelEvent('creation_example_selected', {
      source: 'homepage_nudge',
      example: item.id,
    });
  }

  function startBlank() {
    setOpen(false);
    prepareBananaGenerator({ focus: 'prompt' });
    trackFunnelEvent('generator_focused', { source: 'homepage_nudge' });
  }

  const slots = [-3, -2, -1, 0, 1, 2, 3];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        ref={dialogRef}
        initialFocus={dialogRef}
        className="creation-nudge border-border bg-popover text-popover-foreground max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] overflow-y-auto p-0 shadow-2xl sm:max-w-[72rem] sm:rounded-[1.75rem]"
      >
        <div className="creation-nudge__surface px-5 pt-7 pb-5 sm:px-8 sm:pt-7 sm:pb-6">
          <div className="border-primary/40 bg-primary/10 text-primary mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide uppercase">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {m['growth.creation_nudge.eyebrow']()}
          </div>
          <DialogTitle className="max-w-2xl text-3xl leading-tight font-semibold tracking-tight sm:text-[2rem]">
            {m['growth.creation_nudge.title']()}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground mt-2 max-w-2xl text-sm leading-6 sm:text-base">
            {m['growth.creation_nudge.description']()}
          </DialogDescription>

          <div
            className="creation-nudge__viewport"
            style={
              {
                '--nudge-motion-ms': `${motionDuration}ms`,
              } as CSSProperties
            }
            tabIndex={0}
            role="region"
            aria-label={m['growth.creation_nudge.title']()}
            onPointerMove={carousel.onPointerMove}
            onPointerLeave={() => {
              setHoveredKey(null);
              carousel.clearEdge();
            }}
            onPointerDown={carousel.onPointerDown}
            onPointerUp={carousel.onPointerUp}
            onPointerCancel={carousel.onPointerCancel}
            onKeyDown={(event) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                move(event.key === 'ArrowLeft' ? -1 : 1);
              }
            }}
          >
            <div
              className={[
                'creation-nudge__edge creation-nudge__edge--left',
                edgeDirection === -1 ? 'is-active' : '',
                edgeIntensity === 2 ? 'is-fast' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-hidden="true"
            >
              <ChevronsLeft />
            </div>
            <div
              className={[
                'creation-nudge__edge creation-nudge__edge--right',
                edgeDirection === 1 ? 'is-active' : '',
                edgeIntensity === 2 ? 'is-fast' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-hidden="true"
            >
              <ChevronsRight />
            </div>
            <div className="creation-nudge__track">
              {items.length > 0 &&
                slots.map((slot) => {
                  const item =
                    items[wrapShowcaseIndex(safeIndex + slot, items.length)];
                  const cardKey = `${item.id}:${slot}`;
                  const isActive =
                    hoveredKey && !edgeActive
                      ? hoveredKey === cardKey
                      : slot === (moveDirection || 0);
                  return (
                    <button
                      key={cardKey}
                      type="button"
                      className={[
                        'creation-nudge__card',
                        isActive ? 'is-active' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      style={
                        {
                          '--nudge-x': `calc(${(slot - moveDirection) * 100}% + ${(slot - moveDirection) * 12}px)`,
                        } as CSSProperties
                      }
                      onPointerEnter={() => setHoveredKey(cardKey)}
                      onFocus={() => setHoveredKey(cardKey)}
                      onBlur={() => setHoveredKey(null)}
                      onClick={() => startWithItem(item)}
                      disabled={!!preparingId}
                    >
                      <span className="creation-nudge__image">
                        <img
                          src={item.image}
                          alt=""
                          width={item.width}
                          height={item.height}
                          loading={Math.abs(slot) <= 2 ? 'eager' : 'lazy'}
                          decoding="async"
                          onError={() =>
                            setBrokenIds((current) => {
                              const next = new Set(current);
                              next.add(item.id);
                              return next;
                            })
                          }
                        />
                      </span>
                      <span className="creation-nudge__label">
                        <strong>{neutralPromptCopy(item.title)}</strong>
                        {preparingId === item.id ? (
                          <LoaderCircle
                            className="text-primary size-4 shrink-0 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <ArrowRight
                            className="text-primary size-4 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>

          <Button
            type="button"
            onClick={() => activeItem && startWithItem(activeItem)}
            disabled={!activeItem || !!preparingId}
            className="bg-primary text-primary-foreground hover:bg-primary/90 mt-5 h-12 w-full rounded-full text-base font-semibold"
          >
            {preparingId ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Sparkles className="size-4" aria-hidden="true" />
            )}
            {m['prompt_library.use']()}
          </Button>
          <button
            type="button"
            onClick={startBlank}
            className="text-muted-foreground decoration-border hover:text-foreground focus-visible:outline-ring mt-4 flex w-full items-center justify-center gap-2 text-sm font-medium underline underline-offset-4 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <PenLine className="size-4" aria-hidden="true" />
            {m['growth.creation_nudge.own_prompt']()}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
