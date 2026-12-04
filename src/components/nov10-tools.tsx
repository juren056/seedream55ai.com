import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

import { HomeResourceLinks } from '@/blocks/home-resource-links';

export function Nov10Tools({
  mobile,
  language,
  onNavigate,
}: {
  mobile?: boolean;
  language?: string;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timeout = useRef<number>(undefined);
  const id = useId();
  const schedule = (value: boolean, delay: number) => {
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setOpen(value), delay);
  };
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => () => window.clearTimeout(timeout.current), []);
  return (
    <div
      ref={root}
      className={mobile ? 'nov-tools nov-tools-mobile' : 'nov-tools'}
      onMouseEnter={mobile ? undefined : () => schedule(true, 120)}
      onMouseLeave={
        mobile
          ? undefined
          : () => {
              window.clearTimeout(timeout.current);
              if (!root.current?.contains(document.activeElement))
                schedule(false, 300);
            }
      }
      onBlur={(event) => {
        if (!mobile && !event.currentTarget.contains(event.relatedTarget))
          schedule(false, 300);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          window.clearTimeout(timeout.current);
          setOpen(false);
          trigger.current?.focus();
          return;
        }
        if (mobile || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
        event.preventDefault();
        setOpen(true);
        const current = document.activeElement;
        requestAnimationFrame(() => {
          const links = [...(root.current?.querySelectorAll('a') || [])];
          const index = links.indexOf(current as HTMLAnchorElement);
          const direction = event.key === 'ArrowDown' ? 1 : -1;
          links[
            index < 0
              ? direction === 1
                ? 0
                : links.length - 1
              : (index + direction + links.length) % links.length
          ]?.focus();
        });
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          window.clearTimeout(timeout.current);
          setOpen(!open);
        }}
      >
        {language === 'es'
          ? 'Herramientas'
          : language === 'zh'
            ? '工具'
            : language === 'ja'
              ? 'ツール'
              : 'Tools'}{' '}
        <ChevronDown size={14} aria-hidden />
      </button>
      <div
        id={id}
        className="nov-tools-panel"
        style={
          mobile
            ? undefined
            : { maxHeight: 'min(72dvh, 40rem)', overflowY: 'auto' }
        }
        hidden={!open}
      >
        <HomeResourceLinks
          mobile={mobile}
          onNavigate={() => {
            setOpen(false);
            onNavigate?.();
          }}
        />
      </div>
    </div>
  );
}
