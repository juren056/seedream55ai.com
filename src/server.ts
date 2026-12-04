import handler from '@tanstack/react-start/server-entry';
import * as Sentry from '@sentry/tanstackstart-react';

import { unpublishedLocaleTarget } from './config/locale/publication';
import { observeCreditCountry, withCreditCountry } from './core/credit-geo';
import { withRegistrationLocation } from './core/registration-location';
import { isRetiredPublicPath } from './lib/public-brand';
import { paraglideMiddleware } from './paraglide/server.js';

// On Cloudflare Workers, stash the binding env (D1, ASSETS, …) on globalThis
// so synchronous code paths (e.g. the db() singleton with DATABASE_PROVIDER=d1)
// can reach bindings without threading the request context through every call.
// The specifier is kept non-literal so bundlers leave the import to runtime;
// outside workerd the import rejects and we just move on.
const CF_WORKERS_MODULE = 'cloudflare:workers';
let cfEnvPromise: Promise<void> | null = null;

function ensureCloudflareEnv(): Promise<void> {
  if (!cfEnvPromise) {
    cfEnvPromise = import(/* @vite-ignore */ CF_WORKERS_MODULE)
      .then((mod) => {
        (globalThis as any).__CF_ENV__ = mod.env;
      })
      .catch(() => {
        // Not running on Cloudflare Workers — nothing to stash.
      });
  }
  return cfEnvPromise;
}

// Custom server entry — wraps every request in Paraglide's middleware so
// getLocale() resolves per-request (AsyncLocalStorage) during SSR.
const sentryDsn = process.env.SENTRY_DSN || process.env.VITE_SENTRY_DSN;
const buildVersion = (
  process.env.APP_BUILD_VERSION ||
  process.env.VERCEL_GIT_COMMIT_SHA ||
  process.env.GIT_COMMIT_SHA ||
  ''
)
  .trim()
  .slice(0, 12);

function markBuild(response: Response) {
  if (!buildVersion) return response;
  const headers = new Headers(response.headers);
  headers.set('x-app-version', buildVersion);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const KNOWN_SCANNER_PATHS = [
  /^\/\.env(?:\/|$)/i,
  /^\/\.git(?:\/|$)/i,
  /^\/wp-admin(?:\/|$)/i,
  /^\/wp-login\.php$/i,
  /^\/xmlrpc\.php$/i,
  /^\/phpmyadmin(?:\/|$)/i,
  /^\/vendor\/phpunit(?:\/|$)/i,
];

function rejectKnownScannerPath(pathname: string): Response | null {
  if (!KNOWN_SCANNER_PATHS.some((pattern) => pattern.test(pathname))) {
    return null;
  }
  return new Response('Not found', {
    status: 404,
    headers: {
      'Cache-Control': 'public, max-age=86400, immutable',
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || 'production',
    sendDefaultPii: false,
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE || 0.1),
  });
}

const serverEntry = {
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (isRetiredPublicPath(url.pathname)) {
      return markBuild(
        new Response(
          'This article has been retired. Explore current Seedream guides at /blog.',
          {
            status: 410,
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              'Cache-Control': 'public, max-age=3600',
              'X-Robots-Tag': 'noindex, follow',
            },
          }
        )
      );
    }
    const localeTarget = unpublishedLocaleTarget(url.pathname);
    if (localeTarget !== null) {
      return markBuild(
        new Response(null, {
          status: req.method === 'GET' || req.method === 'HEAD' ? 302 : 307,
          headers: {
            Location: `${localeTarget}${url.search}`,
            'Cache-Control': 'no-store',
          },
        })
      );
    }
    const scannerResponse = rejectKnownScannerPath(url.pathname);
    if (scannerResponse) return markBuild(scannerResponse);

    await ensureCloudflareEnv();
    if (
      req.method === 'GET' &&
      url.pathname !== '/' &&
      url.pathname.endsWith('/') &&
      (url.pathname === '/api/' || !url.pathname.startsWith('/api/'))
    ) {
      url.pathname = url.pathname.replace(/\/+$/, '');
      return markBuild(
        new Response(null, {
          status: 308,
          headers: { Location: `${url.pathname}${url.search}${url.hash}` },
        })
      );
    }
    // Cloudflare overwrites this header at the edge; never trust it on non-Worker hosts.
    const country = (globalThis as any).__CF_ENV__?.DB
      ? (req as Request & { cf?: { country?: string } }).cf?.country ||
        req.headers.get('cf-ipcountry') ||
        ''
      : '';
    const registrationIp = (globalThis as any).__CF_ENV__?.DB
      ? req.headers.get('cf-connecting-ipv6') ||
        req.headers.get('cf-connecting-ip')
      : null;
    return withRegistrationLocation(country, registrationIp, () =>
      withCreditCountry(country, async () => {
        if (
          country === 'IN' &&
          /^\/(?:zh\/|ja\/|es\/)?api(?:\/|$)/.test(url.pathname)
        ) {
          const { getAuth } = await import('./core/auth');
          const session = await getAuth().api.getSession({
            headers: req.headers,
          });
          if (session?.user) await observeCreditCountry(session.user.id);
        }
        return markBuild(
          await paraglideMiddleware(req, () => handler.fetch(req))
        );
      })
    );
  },
};

export default sentryDsn
  ? Sentry.wrapFetchWithSentry(serverEntry)
  : serverEntry;
