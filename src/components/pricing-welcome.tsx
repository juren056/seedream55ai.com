import { useEffect, useRef } from 'react';

const SESSION_KEY = 'seedream:pricing-welcome:v1';
const COLORS = ['#60e4f2', '#b69cff', '#ffe379', '#ff9eaf', '#a5edcc'];
let shownInDocument = false;

/** A decorative, nonblocking welcome, shared across pricing-page languages. */
export function PricingWelcome() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches || shownInDocument) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    let stopped = false;
    let started = false;
    const stop = () => {
      stopped = true;
      if (timer !== undefined) clearTimeout(timer);
      cancelAnimationFrame(frame);
      canvas.hidden = true;
      canvas.width = 0;
      canvas.height = 0;
    };
    const motion = () => {
      if (reduced.matches) stop();
    };
    const play = () => {
      if (stopped || reduced.matches || document.visibilityState !== 'visible')
        return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]'))
        return;
      const context = canvas.getContext('2d');
      if (!context) return;
      if (shownInDocument) return;
      try {
        if (sessionStorage.getItem(SESSION_KEY)) return;
        sessionStorage.setItem(SESSION_KEY, 'shown');
      } catch {
        // Optional storage must never affect pricing or checkout.
      }
      shownInDocument = true;
      started = true;

      const width = window.innerWidth;
      const height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.scale(ratio, ratio);
      canvas.hidden = false;
      const mobile = width < 768;
      const count = mobile ? 108 : 240;
      const particles = Array.from({ length: count }, (_, i) => {
        const side = i % 2 === 0 ? 1 : -1;
        return {
          x: side === 1 ? 12 : width - 12,
          y: Math.min(height * 0.78, 760) + Math.random() * 24,
          vx:
            side *
            (mobile
              ? 2.2 + Math.random() * 5.3
              : 4 + Math.random() * Math.min(22, width * 0.014)),
          vy: -11 - Math.random() * 9,
          size: 4.5 + Math.random() * 5,
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.18,
          color: COLORS[i % COLORS.length],
        };
      });
      let start = 0;
      let previous = 0;
      const draw = (now: number) => {
        if (stopped) return;
        if (!start) start = previous = now;
        const elapsed = now - start;
        if (elapsed >= 2600) {
          stop();
          return;
        }
        const step = Math.min(now - previous, 32) / (1000 / 60);
        previous = now;
        context.clearRect(0, 0, width, height);
        context.save();
        context.beginPath();
        context.rect(0, Math.min(120, height * 0.2), width, height);
        context.clip();
        context.globalAlpha = Math.min(1, (2600 - elapsed) / 650);
        particles.forEach((particle) => {
          particle.x += particle.vx * step;
          particle.y += particle.vy * step;
          particle.vy += 0.26 * step;
          particle.vx *= Math.pow(0.992, step);
          particle.angle += particle.spin * step;
          context.save();
          context.translate(particle.x, particle.y);
          context.rotate(particle.angle);
          context.fillStyle = particle.color;
          context.fillRect(
            -particle.size / 2,
            -particle.size / 4,
            particle.size,
            particle.size *
              (0.4 + 0.3 * Math.abs(Math.cos(elapsed / 180 + particle.angle)))
          );
          context.restore();
        });
        context.restore();
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
    };
    const schedule = () => {
      if (timer !== undefined) clearTimeout(timer);
      if (!stopped && !started && document.visibilityState === 'visible') {
        timer = setTimeout(play, 350);
      }
    };
    const visibility = () => {
      if (document.visibilityState !== 'visible') {
        if (started) stop();
        else if (timer !== undefined) clearTimeout(timer);
      } else schedule();
    };
    const resize = () => {
      if (started) stop();
    };

    document.addEventListener('visibilitychange', visibility);
    reduced.addEventListener('change', motion);
    window.addEventListener('resize', resize);
    schedule();
    return () => {
      stop();
      document.removeEventListener('visibilitychange', visibility);
      reduced.removeEventListener('change', motion);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={0}
      height={0}
      hidden
      aria-hidden="true"
      data-pricing-welcome
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 25,
      }}
    />
  );
}
