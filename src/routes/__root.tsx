/// <reference types="vite/client" />
import { useEffect, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  type ErrorComponentProps,
} from '@tanstack/react-router';
import * as Sentry from '@sentry/tanstackstart-react';
import { ThemeProvider } from 'next-themes';

import { Link } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { brandAssetUrl } from '@/config/brand';
import { isRtlLocale } from '@/config/locale';
import { getQueryClient } from '@/lib/query-client';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { usePublicConfig } from '@/hooks/use-public-config';
import { BackgroundTaskNotifications } from '@/blocks/background-task-notifications';
import { CheckoutExitRetention } from '@/blocks/checkout-exit-retention';
import { DownloadPaymentPrompt } from '@/blocks/download-payment-prompt';
import { PurchaseActivityNotice } from '@/blocks/purchase-activity';
import { SeedreamPackOfferProvider } from '@/blocks/seedream-image-pack';
import { AcquisitionCapture } from '@/components/acquisition-capture';
import { AuthCompletion } from '@/components/analytics/auth-completion';
import { GoogleAnalytics } from '@/components/analytics/google-analytics';
import { MicrosoftClarity } from '@/components/analytics/microsoft-clarity';
import { Plausible } from '@/components/analytics/plausible';
import { CustomerService } from '@/components/customer-service';
import { GoogleOneTap } from '@/components/google-one-tap';
import { ReferralClaimEffect } from '@/components/referral-claim-effect';
import { RetentionObserver } from '@/components/retention-observer';
import { Toaster } from '@/components/ui/sonner';

import '@fontsource-variable/inter';
import '@/styles/globals.css';

export const Route = createRootRoute({
  head: () => {
    const locale = getLocale();

    return {
      meta: [
        { charSet: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#080e18' },
        { name: 'application-name', content: envConfigs.app_name },
        { name: 'apple-mobile-web-app-title', content: envConfigs.app_name },
        {
          title: m['common.metadata.title']({}, { locale: locale as any }),
        },
        {
          name: 'description',
          content: m['common.metadata.description'](
            {},
            { locale: locale as any }
          ),
        },
      ],
      links: [
        {
          rel: 'icon',
          href: brandAssetUrl('/favicon.ico'),
          type: 'image/x-icon',
          sizes: '16x16 32x32 48x48 96x96',
        },
        {
          rel: 'icon',
          href: brandAssetUrl('/favicon-48x48.png'),
          type: 'image/png',
          sizes: '48x48',
        },
        {
          rel: 'icon',
          href: brandAssetUrl('/favicon-96x96.png'),
          type: 'image/png',
          sizes: '96x96',
        },
        {
          rel: 'icon',
          href: brandAssetUrl('/favicon.svg'),
          type: 'image/svg+xml',
        },
        {
          rel: 'apple-touch-icon',
          href: brandAssetUrl('/apple-touch-icon.png'),
          sizes: '180x180',
        },
        { rel: 'manifest', href: brandAssetUrl('/site.webmanifest') },
      ],
    };
  },
  component: RootComponent,
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
  errorComponent: RootError,
});

function RootComponent() {
  return (
    <QueryClientProvider client={getQueryClient()}>
      <ThemeProvider
        attribute="class"
        defaultTheme="dark"
        storageKey="banana21-theme-v2"
        enableSystem
        disableTransitionOnChange
      >
        <SeedreamPackOfferProvider>
          <Outlet />
        </SeedreamPackOfferProvider>
        <Toaster position="top-center" richColors />
        <AcquisitionCapture />
        <GoogleOneTap />
        <ReferralClaimEffect />
        <AuthCompletion />
        <BackgroundTaskNotifications />
        <PublicRuntimeIntegrations />
        <PurchaseActivityNotice />
        <CheckoutExitRetention />
        <DownloadPaymentPrompt />
      </ThemeProvider>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}

/**
 * Runtime integrations intentionally load from the CDN-cached public config
 * endpoint after hydration. Keeping DB-backed settings out of the root route
 * means crawlers and anonymous page views cannot wake Postgres during SSR.
 */
function PublicRuntimeIntegrations() {
  const { data: configs } = usePublicConfig();
  const gaId = configs?.google_analytics_id?.trim() || '';
  const crispWebsiteId =
    configs?.crisp_enabled === 'true'
      ? configs.crisp_website_id?.trim() || ''
      : '';
  const tawkPropertyId =
    configs?.tawk_enabled === 'true'
      ? configs.tawk_property_id?.trim() || ''
      : '';
  const tawkWidgetId =
    configs?.tawk_enabled === 'true'
      ? configs.tawk_widget_id?.trim() || ''
      : '';

  return (
    <>
      <GoogleAnalytics measurementId={gaId} />
      <CustomerService
        crispWebsiteId={crispWebsiteId || undefined}
        tawkPropertyId={tawkPropertyId || undefined}
        tawkWidgetId={tawkWidgetId || undefined}
      />
    </>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  const locale = getLocale();

  return (
    <html
      lang={locale}
      dir={isRtlLocale(locale) ? 'rtl' : 'ltr'}
      suppressHydrationWarning
    >
      <head>
        <HeadContent />
        <Plausible domain={new URL(envConfigs.app_url).hostname} />
        <script src="https://code.market/widget.min.js" async />
        <MicrosoftClarity projectId="z43ns58l5l" />
      </head>
      <body className="font-sans antialiased">
        {children}
        <RetentionObserver />
        <Scripts />
      </body>
    </html>
  );
}

function NotFound() {
  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-6xl font-bold">404</h1>
      <p className="text-muted-foreground">{m['common.not_found.message']()}</p>
      <Link href="/" className="text-sm underline underline-offset-4">
        {m['common.not_found.back_home']()}
      </Link>
    </div>
  );
}

function RootError({ error, reset }: ErrorComponentProps) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-bold">{m['common.error.title']()}</h1>
      <p className="text-muted-foreground">{m['common.error.message']()}</p>
      {import.meta.env.DEV && error instanceof Error && (
        <pre className="bg-muted mt-2 max-w-lg overflow-auto rounded p-4 text-xs">
          {error.message}
        </pre>
      )}
      <button
        type="button"
        onClick={reset}
        className="text-sm underline underline-offset-4"
      >
        {m['common.error.retry']()}
      </button>
    </div>
  );
}
