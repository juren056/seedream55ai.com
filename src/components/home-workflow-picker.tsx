import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Pause, Play } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import type { HomeWorkflowConfig, HomeWorkflowId } from '@/lib/home-workflows';

/** Reuses the generator's existing four-case area; never mounts another workbench. */
export function HomeWorkflowExamples({
  config,
  id,
  expanded,
  onSelect,
  disabled,
}: {
  config: HomeWorkflowConfig;
  id: string;
  expanded: boolean;
  onSelect: (id: HomeWorkflowId) => void;
  disabled: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [playing, setPlaying] = useState(true);
  const [visibleItems, setVisibleItems] = useState<boolean[]>([]);
  const visible = visibleItems[active] === true;
  const [foreground, setForeground] = useState(true);
  // Positions are row-major; visit top-left, top-right, bottom-right, bottom-left.
  const advance = () => setActive((current) => [1, 3, 0, 2][current]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        setVisibleItems((previous) => {
          const next = [...previous];
          entries.forEach((entry) => {
            const index = videos.current.indexOf(
              entry.target as HTMLVideoElement
            );
            if (index >= 0)
              next[index] =
                entry.isIntersecting && entry.intersectionRatio >= 0.5;
          });
          return next;
        });
      },
      { threshold: [0, 0.5] }
    );
    const posters = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const video = entry.target as HTMLVideoElement;
          video.poster = video.dataset.poster ?? '';
          posters.unobserve(video);
        });
      },
      { rootMargin: '200px' }
    );
    videos.current.forEach((video) => {
      if (video) {
        observer.observe(video);
        posters.observe(video);
      }
    });
    const visibility = () => setForeground(!document.hidden);
    visibility();
    document.addEventListener('visibilitychange', visibility);
    return () => {
      observer.disconnect();
      posters.disconnect();
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    videos.current.forEach((video, index) => {
      if (!video) return;
      if (index === active && playing && visible && foreground) {
        void video.play().catch(() => {
          if (!cancelled) setPlaying(false);
        });
      } else video.pause();
    });
    return () => {
      cancelled = true;
      videos.current.forEach((video) => video?.pause());
    };
  }, [active, playing, visible, foreground, expanded]);

  return (
    <div
      ref={root}
      id={id}
      className="banana-generator__example-grid home-workflow-cases"
      role="group"
      aria-label={config.examples}
      tabIndex={-1}
      data-expanded={expanded}
    >
      {(['transparent', 'product', 'edit', 'character'] as const).map(
        (key, index) => {
          const item = config.items.find((item) => item.id === key)!;
          return (
            <article
              className="home-workflow-case"
              key={key}
              data-playing={
                active === index && playing && visible && foreground
              }
            >
              <button
                className="banana-generator__example"
                type="button"
                disabled={disabled}
                onPointerEnter={(event) => {
                  if (event.pointerType !== 'mouse') return;
                  setHovered(index);
                  setActive(index);
                  setPlaying(true);
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === 'mouse') setHovered(null);
                }}
                onPointerCancel={() => setHovered(null)}
                onClick={() => onSelect(key)}
                aria-label={`${config.load}: ${item.label}`}
              >
                <video
                  ref={(element) => {
                    videos.current[index] = element;
                  }}
                  src={item.video}
                  data-poster={item.image}
                  aria-label={item.label}
                  muted
                  playsInline
                  preload="none"
                  loop={hovered === index}
                  onEnded={(event) => {
                    if (index !== active || hovered === index) return;
                    event.currentTarget.currentTime = 0;
                    advance();
                  }}
                  onError={() => {
                    if (index === active) setPlaying(false);
                  }}
                />
                <span>
                  <strong>{item.label}</strong>
                  <ArrowUpRight size={15} aria-hidden />
                </span>
              </button>
              <Link href={item.href}>
                {config.details}
                <ArrowUpRight size={12} aria-hidden />
              </Link>
            </article>
          );
        }
      )}
      <div className="home-workflow-playback">
        <div className="home-workflow-source">
          <a
            href="https://seed.bytedance.com/zh/seedream5_5"
            target="_blank"
            rel="noreferrer"
          >
            {config.source}
          </a>
          <span>{config.notice}</span>
        </div>
        <button
          type="button"
          onClick={() => setPlaying((value) => !value)}
          aria-label={playing ? config.pause : config.play}
        >
          {playing ? (
            <Pause size={14} aria-hidden />
          ) : (
            <Play size={14} aria-hidden />
          )}
          {playing ? config.pause : config.play}
        </button>
      </div>
    </div>
  );
}
