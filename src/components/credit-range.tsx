import { useEffect, useId, useRef, useState } from 'react';
import { MoveHorizontal, Pointer } from 'lucide-react';

import '@/styles/credit-range.css';

/** Native discrete slider; the gesture cue never changes its selected value. */
export function CreditRange({
  value,
  max,
  currentLabel,
  hint,
  help,
  label,
  valueText,
  ticks,
  onValueChange,
}: {
  value: number;
  max: number;
  currentLabel: string;
  hint: string;
  help: string;
  label: string;
  valueText: string;
  ticks: string[];
  onValueChange: (value: number) => void;
}) {
  const root = useRef<HTMLLabelElement>(null);
  const helpId = useId();
  const [visible, setVisible] = useState(false);
  const [used, setUsed] = useState(false);

  useEffect(() => {
    const element = root.current;
    if (!element || used || typeof IntersectionObserver === 'undefined') return;
    let inView = false;
    const sync = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio >= 0.6;
        sync();
      },
      { threshold: 0.6 }
    );
    observer.observe(element);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [used]);

  return (
    <label
      ref={root}
      className="nov-pricing-range credit-range"
      data-hint-state={used ? 'used' : visible ? 'visible' : 'paused'}
    >
      <span className="credit-range-heading">
        <span className="credit-range-current">{currentLabel}</span>
        <span className="credit-range-hint" aria-hidden="true">
          <span className="credit-range-gesture">
            <MoveHorizontal className="credit-range-arrows" strokeWidth={1.8} />
            <Pointer className="credit-range-hand" strokeWidth={1.8} />
          </span>
          <span>{hint}</span>
        </span>
      </span>
      <input
        type="range"
        min={0}
        max={max}
        step={1}
        value={value}
        data-position={value}
        aria-label={label}
        aria-describedby={helpId}
        aria-valuetext={valueText}
        onFocus={() => setUsed(true)}
        onKeyDown={() => setUsed(true)}
        onPointerDown={(event) => {
          setUsed(true);
          if (event.pointerType === 'touch')
            event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onChange={(event) => onValueChange(Number(event.currentTarget.value))}
      />
      <span className="nov-price-ticks" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick}>{tick}</span>
        ))}
      </span>
      <span id={helpId} className="sr-only">
        {help}
      </span>
    </label>
  );
}
