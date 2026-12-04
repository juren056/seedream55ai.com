const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Require a positive rejection, never an HTTP code or detector mention alone. */
export function isExplicitProviderViolation(message: string) {
  if (
    /timeout|timed out|unavailable|outage|failed to (?:check|moderate)|moderation[_ -](?:error|failed)|\b(?:408|429|500|502|503|504)\b/i.test(
      message
    )
  )
    return false;
  return /content[_ -]policy[_ -]violation|content[_ -]policy[_ -]blocked|safety[_ -]rejected|content[_ -]safety[_ -]violation|flagged by (?:a )?content checker|(?:blocked|rejected|violates|violation).{0,50}(?:content policy|safety policy|nsfw)|(?:nsfw|content policy|safety policy).{0,50}(?:blocked|rejected|violation)/i.test(
    message
  );
}

export type ViolationEvent = { id: string; at: number };

/** Rebuild from durable unique task IDs: no counter races or callback increments. */
export function violationCooldown(events: ViolationEvent[], now = Date.now()) {
  const ordered = [...new Map(events.map((e) => [e.id, e])).values()]
    .filter((e) => Number.isFinite(e.at) && e.at <= now && e.at > now - 2 * DAY)
    .sort((a, b) => a.at - b.at);
  let until = 0;
  let reason = '';
  let shortStart = 0;
  let dayStart = 0;
  for (let i = 0; i < ordered.length; i++) {
    const at = ordered[i].at;
    while (ordered[shortStart].at < at - 10 * MINUTE) shortStart++;
    while (ordered[dayStart].at < at - DAY) dayStart++;
    const duration =
      i - dayStart + 1 >= 5 ? DAY : i - shortStart + 1 >= 3 ? 30 * MINUTE : 0;
    if (duration && at + duration > until) {
      until = at + duration;
      reason =
        duration === DAY
          ? 'repeated_content_violations_24h'
          : 'repeated_content_violations_10m';
    }
  }
  return {
    count24h: ordered.filter((e) => e.at > now - DAY).length,
    restrictedUntil: until > now ? new Date(until) : null,
    reason,
  };
}
