import {
  acquisitionPath,
  isAcquisitionPage,
  type AcquisitionInput,
} from './acquisition';
import { apiPost } from './api-client';

let queue: Promise<void> = Promise.resolve();
let lastSent = '';
let documentReferrerUsed = false;
const BOUNDARY_KEY = 'seedream:acquisition:identity-boundary:v1';
function currentInput(suppress = true): AcquisitionInput | null {
  if (typeof window === 'undefined' || !isAcquisitionPage(location.pathname))
    return null;
  const url = new URL(location.href);
  const utm: AcquisitionInput['utm'] = {};
  for (const key of [
    'source',
    'medium',
    'campaign',
    'content',
    'term',
  ] as const) {
    const value = url.searchParams.get('utm_' + key);
    if (value) utm[key] = value.slice(0, 200);
  }
  let referrer = '';
  if (!documentReferrerUsed && document.referrer) {
    try {
      referrer = new URL(document.referrer).origin;
    } catch {
      /* unavailable */
    }
  }
  const path = acquisitionPath(url.pathname);
  const signature = JSON.stringify({ path, utm });
  try {
    if (
      suppress &&
      sessionStorage.getItem(BOUNDARY_KEY) === signature &&
      (!referrer || referrer === location.origin)
    ) {
      return { path, utm: {}, referrer: '' };
    }
  } catch {
    /* Storage restrictions must not block registration. */
  }
  return { path, utm, referrer };
}
/** Serialize cookie updates; auth awaits the queue before leaving for OAuth. */
export function captureAcquisition(): Promise<void> {
  const input = currentInput();
  if (!input) return queue;
  const key = JSON.stringify(input);
  if (key === lastSent) return queue;
  lastSent = key;
  const deadline = Date.now() + 2500;
  queue = queue.then(async () => {
    try {
      const remaining = deadline - Date.now();
      if (remaining <= 0) throw new Error('Capture deadline reached');
      await apiPost('/api/acquisition', input, AbortSignal.timeout(remaining));
      documentReferrerUsed = true;
    } catch {
      if (lastSent === key) lastSent = '';
    } // Optional analytics must never block sign-up.
  });
  return queue;
}
export function acquisitionIdentityBoundary() {
  if (typeof window === 'undefined') return;
  documentReferrerUsed = true;
  const input = currentInput(false);
  if (input)
    try {
      sessionStorage.setItem(
        BOUNDARY_KEY,
        JSON.stringify({ path: input.path, utm: input.utm })
      );
    } catch {
      /* optional */
    }
  lastSent = '';
}
export function isAcquisitionAuthRequest(url: string) {
  return /\/(?:sign-up|sign-in|one-tap)(?:\/|$)/.test(
    new URL(
      url,
      typeof location === 'undefined' ? 'http://localhost' : location.origin
    ).pathname
  );
}
