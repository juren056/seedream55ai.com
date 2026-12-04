import { useEffect, useRef } from 'react';

/** Keep the complete amount on one line within its available price column. */
export function FitPrice({ children }: { children: string }) {
  const container = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = container.current;
    const label = text.current;
    if (!box || !label) return;
    let disposed = false;
    let signature = '';
    const fit = (force = false) => {
      if (disposed || box.clientWidth === 0) return;
      const style = getComputedStyle(box);
      const nextSignature = [
        box.clientWidth,
        style.fontSize,
        style.fontWeight,
        style.fontFamily,
        style.letterSpacing,
      ].join('|');
      // Scaling changes height too; only refit for width or base-font changes.
      if (!force && nextSignature === signature) return;
      label.style.fontSize = '1em';
      // scrollWidth stays in layout pixels during dialog scale transitions.
      const natural = label.scrollWidth;
      // Keep the unscaled footprint stable so a following unit hugs the amount.
      box.style.width = `${Math.ceil(natural)}px`;
      // A pixel of breathing room also avoids fractional-pixel overflow.
      const scale =
        natural > 0 ? Math.min(1, (box.clientWidth - 1) / natural) : 1;
      label.style.fontSize = `${Math.max(0.01, scale)}em`;
      signature = [
        box.clientWidth,
        style.fontSize,
        style.fontWeight,
        style.fontFamily,
        style.letterSpacing,
      ].join('|');
    };
    fit();
    const observer = new ResizeObserver(() => fit());
    observer.observe(box);
    void document.fonts.ready.then(() => fit(true));
    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [children]);

  return (
    <span
      ref={container}
      data-fit-price
      style={{
        display: 'block',
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        fontSize: 'inherit',
        fontWeight: 'inherit',
        color: 'inherit',
        lineHeight: 1.15,
      }}
    >
      <span
        ref={text}
        style={{
          display: 'inline-block',
          whiteSpace: 'nowrap',
          overflowWrap: 'normal',
          fontSize: 'inherit',
          fontWeight: 'inherit',
          color: 'inherit',
          letterSpacing: 'inherit',
        }}
      >
        {children}
      </span>
    </span>
  );
}
