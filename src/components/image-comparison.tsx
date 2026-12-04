import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { ArrowLeftRight, RotateCcw } from 'lucide-react';

export function ImageComparison({
  before,
  after,
  beforeLabel,
  afterLabel,
  value,
  onValueChange,
  copy,
}: {
  before: string;
  after: string;
  beforeLabel: string;
  afterLabel: string;
  value: number;
  onValueChange: (value: number) => void;
  copy: { label: string; hint: string; reset: string; error: string };
}) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    active: boolean;
  } | null>(null);
  const [aspect, setAspect] = useState(1);
  const [failed, setFailed] = useState(false);
  const hintId = useId();
  const split = Math.max(0, Math.min(100, value));
  function update(clientX: number) {
    const rect = frame.current?.getBoundingClientRect();
    if (rect?.width)
      onValueChange(
        Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100))
      );
  }
  function start(event: PointerEvent<HTMLDivElement>) {
    if (failed || !event.isPrimary || event.button !== 0) return;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      active: event.pointerType !== 'touch',
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (drag.current.active) update(event.clientX);
  }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 10 : 2;
    const keys: Record<string, number> = {
      ArrowLeft: split - step,
      ArrowRight: split + step,
      ArrowDown: split - step,
      ArrowUp: split + step,
      Home: 0,
      End: 100,
      PageDown: split - 10,
      PageUp: split + 10,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onValueChange(Math.max(0, Math.min(100, next)));
  }
  return (
    <div className="image-comparison">
      <div
        ref={frame}
        className="image-comparison__frame"
        style={{ aspectRatio: aspect }}
        onPointerDown={start}
        onPointerMove={(event) => {
          const current = drag.current;
          if (current?.id !== event.pointerId) return;
          if (!current.active) {
            const dx = Math.abs(event.clientX - current.x);
            const dy = Math.abs(event.clientY - current.y);
            if (dy > 6 && dy >= dx) {
              drag.current = null;
              return;
            }
            if (dx <= 6) return;
            current.active = true;
          }
          update(event.clientX);
        }}
        onPointerUp={(event) => {
          if (drag.current?.id === event.pointerId) update(event.clientX);
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <img
          className="image-comparison__image"
          src={before}
          alt={beforeLabel}
          draggable={false}
          onError={() => setFailed(true)}
        />
        <div
          className="image-comparison__reveal"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <img
            className="image-comparison__image"
            src={after}
            alt={afterLabel}
            draggable={false}
            onLoad={(event) => {
              const img = event.currentTarget;
              if (img.naturalWidth && img.naturalHeight)
                setAspect(img.naturalWidth / img.naturalHeight);
            }}
            onError={() => setFailed(true)}
          />
        </div>
        {!failed ? (
          <>
            <div className="image-comparison__labels" aria-hidden="true">
              <span>{afterLabel}</span>
              <span>{beforeLabel}</span>
            </div>
            <div
              className="image-comparison__divider"
              style={{ left: `${split}%` }}
              aria-hidden="true"
            />
            <div
              className="image-comparison__handle"
              role="slider"
              tabIndex={0}
              style={{ left: `clamp(24px, ${split}%, calc(100% - 24px))` }}
              aria-label={copy.label}
              aria-describedby={hintId}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(split)}
              aria-orientation="horizontal"
              onKeyDown={key}
            >
              <ArrowLeftRight size={20} aria-hidden />
            </div>
          </>
        ) : (
          <div className="image-comparison__error" role="status">
            {copy.error}
          </div>
        )}
      </div>
      <div className="image-comparison__footer">
        <p id={hintId}>
          <ArrowLeftRight size={16} aria-hidden />
          {copy.hint}
        </p>
        <button
          type="button"
          onClick={() => onValueChange(50)}
          disabled={failed}
        >
          <RotateCcw size={15} aria-hidden />
          {copy.reset}
        </button>
      </div>
    </div>
  );
}
