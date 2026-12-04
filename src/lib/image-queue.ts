export type ImageQueueSnapshot = {
  source: 'local' | 'provider';
  aheadCount?: number;
  unit: 'users' | 'tasks';
  waitProgress?: number;
  /** Remaining local wait measured by the server; never inferred from queue size. */
  waitRemainingMs?: number;
};

/** Reveal an estimated countdown only during the final ten seconds. */
export function finalQueueCountdown(remainingMs: number | undefined) {
  if (
    remainingMs === undefined ||
    !Number.isFinite(remainingMs) ||
    remainingMs <= 0 ||
    remainingMs > 10_000
  )
    return undefined;
  return Math.ceil(remainingMs / 1000);
}

/** This is elapsed waiting-window progress, never image-generation progress. */
export function waitingWindowProgress(
  start: number,
  ready: number,
  now: number
) {
  if (![start, ready, now].every(Number.isFinite) || ready <= start)
    return undefined;
  return Math.max(
    0,
    Math.min(100, Math.floor(((now - start) / (ready - start)) * 100))
  );
}

export function providerImageQueue(
  status: string,
  position: unknown
): ImageQueueSnapshot | undefined {
  if (status !== 'IN_QUEUE') return undefined;
  return {
    source: 'provider',
    unit: 'tasks',
    ...(typeof position === 'number' &&
    Number.isSafeInteger(position) &&
    position >= 0
      ? { aheadCount: position }
      : {}),
  };
}
