export const CREATION_NUDGE_STORAGE_KEY = 'seedream:creation-nudge:last-shown';
export const CREATION_NUDGE_DELAY_MS = 5_000;
const COOLDOWN_MS = 3 * 60 * 60 * 1000;

export function canShowCreationNudge(
  lastShown: string | null,
  now = Date.now()
) {
  if (!lastShown) return true;
  const timestamp = Number(lastShown);
  return !Number.isFinite(timestamp) || now - timestamp >= COOLDOWN_MS;
}
