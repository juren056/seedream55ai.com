import { emailOTPClient, oneTapClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

import {
  acquisitionIdentityBoundary,
  captureAcquisition,
  isAcquisitionAuthRequest,
} from '@/lib/acquisition-client';
import { rememberGoogleLinkLogin } from '@/lib/google-link-reminder';
import { localizeHref } from '@/paraglide/runtime.js';

const attributionFetchOptions = {
  onError: (context: { error: unknown }) => {
    const error = context.error as { code?: string } | undefined;
    if (error?.code === 'ACCOUNT_RESTRICTED' && typeof window !== 'undefined')
      window.location.assign(localizeHref('/account-status'));
  },
  onRequest: async (context: { url: string | URL }) => {
    if (isAcquisitionAuthRequest(String(context.url)))
      await captureAcquisition();
  },
  onSuccess: (context: { request: { url: string | URL }; data: unknown }) => {
    const path = new URL(String(context.request.url), baseURL).pathname;
    const data = context.data as { user?: { id?: string } } | null;
    if (
      (path.endsWith('/sign-in/email') || path.endsWith('/sign-up/email')) &&
      typeof data?.user?.id === 'string'
    )
      rememberGoogleLinkLogin(data.user.id);
    if (
      path.endsWith('/sign-out') ||
      (isAcquisitionAuthRequest(String(context.request.url)) && data?.user)
    )
      acquisitionIdentityBoundary();
  },
};

const baseURL =
  typeof window !== 'undefined'
    ? window.location.origin
    : import.meta.env?.VITE_APP_URL || 'http://localhost:3000';

export const authClient = createAuthClient({
  baseURL,
  fetchOptions: attributionFetchOptions,
  plugins: [emailOTPClient()],
});

export const {
  signIn,
  signUp,
  signOut,
  useSession,
  requestPasswordReset,
  resetPassword,
} = authClient;

// Build a per-call auth client with the Google One Tap plugin attached.
// The plugin needs the client_id at construction time, so we can't add
// it to the default `authClient` — callers must pass live configs.
export function getAuthClient(configs: Record<string, string>) {
  return createAuthClient({
    baseURL,
    fetchOptions: attributionFetchOptions,
    plugins:
      configs.google_client_id && configs.google_one_tap_enabled === 'true'
        ? [
            oneTapClient({
              clientId: configs.google_client_id,
              autoSelect: false,
              cancelOnTapOutside: false,
              context: 'signin',
              promptOptions: {
                baseDelay: 1000,
                maxAttempts: 1,
              },
            }),
          ]
        : [],
  });
}
