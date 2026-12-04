import { useEffect, useState } from 'react';
import { ArrowRight, Clock3 } from 'lucide-react';

import {
  finalQueueCountdown,
  type ImageQueueSnapshot,
} from '@/lib/image-queue';

export function GenerationQueueProgress({
  queue,
  copy,
  onAccelerate,
}: {
  queue?: ImageQueueSnapshot;
  onAccelerate?: () => void;
  copy: {
    queued: string;
    waiting: string;
    users: (count: number) => string;
    tasks: (count: number) => string;
    checking: string;
    benefit: string;
    accelerate: string;
    startsIn: (seconds: number) => string;
    submitting: string;
  };
}) {
  const progress = queue?.waitProgress;
  const count = queue?.aheadCount;
  const [clock, setClock] = useState({
    snapshot: queue,
    remaining: queue?.waitRemainingMs,
  });
  const remaining =
    clock.snapshot === queue ? clock.remaining : queue?.waitRemainingMs;
  useEffect(() => {
    const initial =
      queue?.source === 'local' ? queue.waitRemainingMs : undefined;
    if (initial === undefined || !Number.isFinite(initial)) return;
    const anchor = performance.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      clearTimeout(timer);
      const left = Math.max(0, initial - (performance.now() - anchor));
      setClock({ snapshot: queue, remaining: left });
      if (left > 0) timer = setTimeout(tick, Math.min(1000, left));
    };
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [queue]);
  const seconds =
    queue?.source === 'local' ? finalQueueCountdown(remaining) : undefined;
  const submitting = queue?.source === 'local' && remaining === 0;
  const position =
    count !== undefined && count > 0
      ? queue?.unit === 'users'
        ? copy.users(count)
        : copy.tasks(count)
      : count === undefined
        ? copy.checking
        : undefined;
  return (
    <div className="generation-queue">
      <div
        className="generation-queue__summary"
        role="status"
        aria-atomic="true"
      >
        <span className="generation-queue__status">
          <Clock3 size={16} aria-hidden />
          {submitting ? copy.submitting : copy.queued}
        </span>
        {seconds !== undefined ? (
          <strong className="generation-queue__countdown" data-queue-countdown>
            {copy.startsIn(seconds)}
          </strong>
        ) : !submitting && position ? (
          <strong>{position}</strong>
        ) : null}
      </div>
      <div
        className="generation-queue__track"
        role="progressbar"
        aria-label={copy.waiting}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        data-indeterminate={progress === undefined ? 'true' : undefined}
      >
        <span
          style={progress === undefined ? undefined : { width: `${progress}%` }}
        />
      </div>
      <div className="generation-queue__caption">
        <span>{copy.waiting}</span>
        {progress !== undefined && <span>{progress}%</span>}
      </div>
      {queue?.source === 'local' && onAccelerate && (
        <div className="generation-queue__upgrade">
          <p>{copy.benefit}</p>
          <button type="button" onClick={onAccelerate}>
            {copy.accelerate}
            <ArrowRight size={16} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
