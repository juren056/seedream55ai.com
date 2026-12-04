import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { PROMPT_LIBRARY_MANIFEST } from '@/config/prompt-library-manifest';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { apiGet } from '@/lib/api-client';
import { prepareBananaGenerator } from '@/lib/banana-generator-navigation';
import {
  mixHomepageShowcase,
  wrapShowcaseIndex,
  type HomepageShowcaseCatalog,
  type HomepageShowcaseItem,
  type SiteTestShowcaseItem,
} from '@/lib/homepage-showcase';
import { neutralPromptCopy } from '@/lib/public-brand';
import { useEdgeCarousel } from '@/hooks/use-edge-carousel';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';

const HOLD_MS = 1100;
const MOVE_MS = 800;
const WINDOW_RADIUS = 6;
const MAX_AUTOMATIC_IMPRESSIONS = 12;

export function HomepageShowcaseCarousel({
  siteTests,
  copy,
}: {
  siteTests: SiteTestShowcaseItem[];
  copy: Record<string, string>;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const measuredIds = useRef(new Set<string>());
  const measuredEdges = useRef(new Set<-1 | 1>());
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [manualPaused, setManualPaused] = useState(false);
  const [viewportFocused, setViewportFocused] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [selected, setSelected] = useState<HomepageShowcaseItem | null>(null);
  const [brokenIds, setBrokenIds] = useState<Set<string>>(() => new Set());
  const [loadedIds, setLoadedIds] = useState<Set<string>>(() => new Set());
  const [loadTimedOut, setLoadTimedOut] = useState(false);
  useEffect(() => {
    if (!inView || loadTimedOut) return;
    const timer = window.setTimeout(() => setLoadTimedOut(true), 2500);
    return () => window.clearTimeout(timer);
  }, [inView, loadTimedOut]);
  const markLoaded = (id: string) =>
    setLoadedIds((old) => (old.has(id) ? old : new Set(old).add(id)));

  useEffect(() => {
    const element = sectionRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '320px 0px', threshold: 0.05 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const visibility = () => setPageVisible(!document.hidden);
    visibility();
    document.addEventListener('visibilitychange', visibility);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);

  const catalogQuery = useQuery({
    queryKey: ['homepage-showcase', PROMPT_LIBRARY_MANIFEST.revision],
    queryFn: () =>
      apiGet<HomepageShowcaseCatalog>(
        `/data/homepage-showcase-v1.json?v=${PROMPT_LIBRARY_MANIFEST.revision}`
      ),
    enabled: inView,
    staleTime: Infinity,
    retry: 1,
  });

  const items = useMemo(
    () =>
      mixHomepageShowcase(catalogQuery.data?.items || [], siteTests).filter(
        (item) => !brokenIds.has(item.id)
      ),
    [brokenIds, catalogQuery.data?.items, siteTests]
  );
  const carousel = useEdgeCarousel({
    itemCount: items.length,
    enabled: inView && pageVisible,
    paused:
      manualPaused ||
      viewportFocused ||
      selected !== null ||
      (!loadTimedOut &&
        (items.length < 3 ||
          !items.slice(0, 3).every((item) => loadedIds.has(item.id)))),
    hovered: hoveredKey !== null,
    // Owner requests continuous motion for this showcase, independent of OS preference.
    reducedMotion: false,
    normalHoldMs: HOLD_MS,
    normalMoveMs: MOVE_MS,
    continuousIndex: true,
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
  const focusItem = items.length
    ? items[wrapShowcaseIndex(safeIndex + moveDirection, items.length)]
    : undefined;

  useEffect(() => {
    if (edgeDirection === 0 || measuredEdges.current.has(edgeDirection)) return;
    measuredEdges.current.add(edgeDirection);
    trackFunnelEvent('carousel_edge_accelerated', {
      source: 'homepage_showcase',
      direction: edgeDirection === -1 ? 'left' : 'right',
      intensity: edgeIntensity,
    });
  }, [edgeDirection, edgeIntensity]);

  useEffect(() => {
    if (!activeItem || !inView || moveDirection !== 0) return;
    const timer = window.setTimeout(() => {
      if (
        measuredIds.current.has(activeItem.id) ||
        measuredIds.current.size >= MAX_AUTOMATIC_IMPRESSIONS
      )
        return;
      measuredIds.current.add(activeItem.id);
      trackFunnelEvent('showcase_item_viewed', {
        item_id: activeItem.id,
        item_type: activeItem.kind,
        position: safeIndex + 1,
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [activeItem, inView, moveDirection, safeIndex]);

  function openItem(item: HomepageShowcaseItem) {
    setSelected(item);
    trackFunnelEvent('showcase_item_opened', {
      item_id: item.id,
      item_type: item.kind,
    });
  }

  // One DOM node per image: positional keys remounted every visible card at
  // the end of each move, restarting its image fade and producing a flash.
  const windowSize = Math.min(WINDOW_RADIUS * 2 + 1, items.length);
  const slots = Array.from(
    { length: windowSize },
    (_, index) => index - Math.floor(windowSize / 2)
  );

  return (
    <section
      ref={sectionRef}
      className="homepage-showcase"
      aria-labelledby="homepage-showcase-title"
    >
      <header className="homepage-showcase__header">
        <div>
          <h2 id="homepage-showcase-title">{copy.title}</h2>
          <p>{copy.body}</p>
        </div>
        <Link href="/prompts" className="homepage-showcase__library-link">
          {copy.all}
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </header>

      <div
        className="homepage-showcase__viewport"
        style={
          {
            '--showcase-motion-ms': `${motionDuration}ms`,
            '--showcase-focus-ratio':
              focusItem && focusItem.width > 0
                ? focusItem.height / focusItem.width
                : 4 / 3,
          } as CSSProperties
        }
        tabIndex={0}
        role="region"
        aria-label={copy.title}
        onFocusCapture={() => setViewportFocused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setViewportFocused(false);
        }}
        onPointerMove={carousel.onPointerMove}
        onPointerLeave={() => {
          setHoveredKey(null);
          carousel.clearEdge();
        }}
        onPointerDown={carousel.onPointerDown}
        onPointerUp={carousel.onPointerUp}
        onPointerCancel={carousel.onPointerCancel}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            // Keep focus on the stable region while the current card moves.
            event.currentTarget.focus({ preventScroll: true });
            move(event.key === 'ArrowLeft' ? -1 : 1);
          } else if (
            event.key === ' ' &&
            event.target === event.currentTarget
          ) {
            event.preventDefault();
            // An explicit keyboard playback command overrides focus pausing.
            setViewportFocused(false);
            setManualPaused((paused) => !paused);
          }
        }}
      >
        <div className="homepage-showcase__focus" aria-hidden="true" />
        {!items.length && !loadTimedOut && (
          <div className="nov-showcase-skeleton" aria-hidden="true">
            {[-1, 0, 1].map((slot) => (
              <div
                key={slot}
                className="homepage-showcase__card"
                style={
                  {
                    '--showcase-x': `calc(${slot * 100}% + ${slot * 16}px)`,
                  } as CSSProperties
                }
              >
                <div className="nov-image-skeleton" />
              </div>
            ))}
          </div>
        )}
        <div
          className={[
            'homepage-showcase__edge homepage-showcase__edge--left',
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
            'homepage-showcase__edge homepage-showcase__edge--right',
            edgeDirection === 1 ? 'is-active' : '',
            edgeIntensity === 2 ? 'is-fast' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-hidden="true"
        >
          <ChevronsRight />
        </div>
        <div className="homepage-showcase__track">
          {items.length > 0 &&
            slots.map((slot) => {
              const item =
                items[wrapShowcaseIndex(safeIndex + slot, items.length)];
              const cardKey = `${item.id}:${Math.floor((activeIndex + slot) / items.length)}`;
              const becomesCenter =
                moveDirection === 0 ? slot === 0 : slot === moveDirection;
              const spotlight =
                hoveredKey && !edgeActive
                  ? cardKey === hoveredKey
                  : becomesCenter;
              return (
                <article
                  key={cardKey}
                  className={[
                    'homepage-showcase__card',
                    spotlight ? 'is-spotlight' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={
                    {
                      '--showcase-x': `calc(${(slot - moveDirection) * 100}% + ${(slot - moveDirection) * 16}px)`,
                      '--showcase-image-ratio':
                        item.width > 0 ? item.height / item.width : 4 / 3,
                    } as CSSProperties
                  }
                  onPointerEnter={() => setHoveredKey(cardKey)}
                  onFocus={() => setHoveredKey(cardKey)}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget))
                      setHoveredKey(null);
                  }}
                >
                  <button
                    type="button"
                    className="homepage-showcase__open"
                    tabIndex={slot === 0 ? 0 : -1}
                    onClick={() => openItem(item)}
                    aria-label={`${copy.details}: ${neutralPromptCopy(item.title)}`}
                  >
                    <span
                      className="homepage-showcase__image nov-image-skeleton"
                      data-ready={loadedIds.has(item.id) || undefined}
                    >
                      <img
                        src={item.image}
                        alt=""
                        width={item.width}
                        height={item.height}
                        loading={Math.abs(slot) <= 2 ? 'eager' : 'lazy'}
                        decoding="async"
                        onLoad={() => markLoaded(item.id)}
                        ref={(element) => {
                          if (element?.complete && element.naturalWidth)
                            markLoaded(item.id);
                        }}
                        onError={() =>
                          setBrokenIds((current) => {
                            const next = new Set(current);
                            next.add(item.id);
                            return next;
                          })
                        }
                      />
                    </span>
                    <span className="homepage-showcase__body">
                      <strong>{neutralPromptCopy(item.title)}</strong>
                      <span>{item.category}</span>
                    </span>
                  </button>
                </article>
              );
            })}
        </div>
      </div>

      <div className="homepage-showcase__controls">
        <button
          type="button"
          onClick={() => move(-1)}
          aria-label={copy.previous}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setManualPaused((paused) => !paused)}
          aria-label={manualPaused ? copy.play : copy.pause}
          aria-pressed={manualPaused}
        >
          {manualPaused ? (
            <Play size={16} aria-hidden="true" />
          ) : (
            <Pause size={16} aria-hidden="true" />
          )}
        </button>
        <button type="button" onClick={() => move(1)} aria-label={copy.next}>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="homepage-showcase__dialog">
          {selected && (
            <>
              <img
                src={selected.image}
                alt={neutralPromptCopy(selected.title)}
                width={selected.width}
                height={selected.height}
              />
              <div className="homepage-showcase__dialog-body">
                <DialogTitle>{neutralPromptCopy(selected.title)}</DialogTitle>
                <DialogDescription>
                  {selected.kind === 'community'
                    ? selected.category
                    : selected.sourceModel}
                </DialogDescription>
                <div className="homepage-showcase__dialog-actions">
                  {selected.kind === 'community' ? (
                    <Link
                      href={`/prompts?prompt=${encodeURIComponent(selected.id)}#prompt-library`}
                      className="banana-button"
                    >
                      {copy.details}
                      <ChevronRight size={16} aria-hidden="true" />
                    </Link>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="banana-button"
                        onClick={() => {
                          trackFunnelEvent('showcase_prompt_used', {
                            item_id: selected.id,
                            item_type: selected.kind,
                          });
                          prepareBananaGenerator({
                            model: 'nano-banana-2.1',
                            mode:
                              selected.operation === 'edit'
                                ? 'edit'
                                : 'generate',
                            prompt: selected.prompt,
                            aspectRatio: selected.aspectRatio,
                            resolution: selected.resolution,
                            outputCount: 1,
                            imageUrls:
                              selected.operation === 'edit'
                                ? selected.inputs
                                : [],
                            scene:
                              selected.operation === 'edit'
                                ? 'product'
                                : 'poster',
                          });
                          setSelected(null);
                        }}
                      >
                        <Sparkles size={16} aria-hidden="true" />
                        {copy.use}
                      </button>
                      <a
                        href={selected.originalOutput}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="homepage-showcase__secondary"
                      >
                        <ExternalLink size={16} aria-hidden="true" />
                        {copy.original}
                      </a>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
