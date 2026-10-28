import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

import type { createSeedreamFluid, FluidPoint } from '@/lib/seedream-fluid';

import '@/styles/seedream-cursor.css';

const PREF = 'seedream:cursor-effects:v1';
const REGIONS =
  '.banana-hero,.banana-feature-image,.banana-capability-artwork,.homepage-showcase__image';
const MEDIA = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';

export function SeedreamCursorEffect({
  enableLabel,
  disableLabel,
}: {
  enableLabel: string;
  disableLabel: string;
}) {
  const [eligible, setEligible] = useState(false),
    [enabled, setEnabled] = useState(true),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    const desktop = matchMedia(MEDIA),
      reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const device = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const update = () =>
      setEligible(
        desktop.matches &&
          !reduced.matches &&
          !device.connection?.saveData &&
          !(device.deviceMemory && device.deviceMemory <= 2) &&
          !(device.hardwareConcurrency && device.hardwareConcurrency <= 2)
      );
    update();
    try {
      setEnabled(localStorage.getItem(PREF) !== 'off');
    } catch {
      /* Optional preference. */
    }
    desktop.addEventListener('change', update);
    reduced.addEventListener('change', update);
    return () => {
      desktop.removeEventListener('change', update);
      reduced.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    if (!eligible || !enabled || failed) return;
    let engine: ReturnType<typeof createSeedreamFluid> | undefined,
      canvas: HTMLCanvasElement | undefined;
    let host: HTMLElement | undefined,
      frame = 0,
      loading = false,
      canceled = false,
      lastMove = 0,
      lastFrame = 0,
      lastX = 0,
      lastY = 0,
      slow = 0,
      low = false;
    const points: FluidPoint[] = [];
    const touched = new Set<HTMLElement>();
    const blocked = () =>
      document.hidden ||
      !!document.querySelector(
        '[role="dialog"]:not([data-closed]),.banana-generator__processing[role="status"]'
      ) ||
      !!document.activeElement?.closest(
        '.banana-generator,input,textarea,select,[contenteditable="true"]'
      );
    const pause = () => {
      const active =
        frame !== 0 ||
        points.length > 0 ||
        canvas?.dataset.cursorState === 'active';
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      points.length = 0;
      if (active) engine?.clear();
      if (canvas && canvas.dataset.cursorState !== 'idle')
        canvas.dataset.cursorState = 'idle';
    };
    const fail = () => {
      pause();
      engine?.dispose();
      engine = undefined;
      canvas?.remove();
      if (!canceled) setFailed(true);
    };
    const tick = (time: number) => {
      frame = 0;
      if (canceled || !engine || !host) return;
      if (blocked() || time - lastMove > 1250) {
        pause();
        return;
      }
      if (time - lastFrame >= 1000 / 30) {
        const gap = time - lastFrame;
        if (lastFrame && gap > 80) slow++;
        else slow = Math.max(0, slow - 1);
        if (slow > 12 && !low) {
          low = true;
          engine.resize(host.clientWidth, host.clientHeight, true);
          canvas!.dataset.cursorQuality = 'low';
          slow = 0;
        } else if (slow > 24 && low) {
          fail();
          return;
        }
        const start = performance.now();
        try {
          engine.step(
            points.splice(0, 4),
            Math.min(0.033, (time - lastFrame) / 1000 || 0.033)
          );
        } catch {
          fail();
          return;
        }
        if (performance.now() - start > 24) slow++;
        lastFrame = time;
      }
      frame = requestAnimationFrame(tick);
    };
    const move = async (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || canceled) return;
      const target = event.target instanceof Element ? event.target : null;
      const next = target?.closest<HTMLElement>(REGIONS);
      if (
        !next ||
        blocked() ||
        target?.closest(
          '.banana-generator,input,textarea,select,[contenteditable="true"],.seedream-cursor-toggle'
        )
      ) {
        pause();
        return;
      }
      if (loading) return;
      if (!engine) {
        loading = true;
        try {
          const { createSeedreamFluid } = await import('@/lib/seedream-fluid');
          if (canceled || blocked()) return;
          canvas = document.createElement('canvas');
          canvas.className = 'seedream-cursor-canvas';
          canvas.setAttribute('aria-hidden', 'true');
          canvas.dataset.cursorState = 'idle';
          canvas.dataset.cursorQuality = 'normal';
          canvas.addEventListener('webglcontextlost', contextLost);
          engine = createSeedreamFluid(canvas);
        } catch {
          fail();
          return;
        } finally {
          loading = false;
        }
      }
      if (canceled || !engine || !canvas) return;
      const rect = next.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (host !== next) {
        pause();
        host = next;
        host.classList.add('seedream-cursor-host');
        touched.add(host);
        host.append(canvas);
        try {
          engine.resize(rect.width, rect.height, low);
        } catch {
          fail();
          return;
        }
        lastX = event.clientX;
        lastY = event.clientY;
        lastFrame = 0;
      }
      const dx = Math.max(
          -0.12,
          Math.min(0.12, (event.clientX - lastX) / rect.width)
        ),
        dy = Math.max(
          -0.12,
          Math.min(0.12, (event.clientY - lastY) / rect.height)
        );
      lastX = event.clientX;
      lastY = event.clientY;
      if (Math.hypot(dx, dy) < 0.0001) return;
      lastMove = performance.now();
      if (points.length < 4)
        points.push({
          x: (event.clientX - rect.left) / rect.width,
          y: (event.clientY - rect.top) / rect.height,
          dx,
          dy,
          hue: lastMove / 500,
        });
      if (canvas.dataset.cursorState !== 'active')
        canvas.dataset.cursorState = 'active';
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const contextLost = (event: Event) => {
      event.preventDefault();
      fail();
    };
    const visibility = () => {
      if (document.hidden) pause();
    };
    const resize = () => {
      pause();
      host = undefined;
    };
    const leave = () => pause();
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', pause, { passive: true });
    window.addEventListener('blur', pause);
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', pause, { passive: true });
    document.addEventListener('visibilitychange', visibility);
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      canceled = true;
      pause();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', pause);
      window.removeEventListener('blur', pause);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', pause);
      document.removeEventListener('visibilitychange', visibility);
      document.documentElement.removeEventListener('pointerleave', leave);
      canvas?.removeEventListener('webglcontextlost', contextLost);
      engine?.dispose();
      canvas?.remove();
      for (const node of touched) node.classList.remove('seedream-cursor-host');
    };
  }, [eligible, enabled, failed]);

  if (!eligible || failed) return null;
  return (
    <button
      type="button"
      className="seedream-cursor-toggle"
      aria-pressed={enabled}
      onClick={() => {
        const value = !enabled;
        setEnabled(value);
        try {
          localStorage.setItem(PREF, value ? 'on' : 'off');
        } catch {
          /* Keep in-memory preference. */
        }
      }}
    >
      <Sparkles size={14} aria-hidden="true" />
      {enabled ? disableLabel : enableLabel}
    </button>
  );
}
