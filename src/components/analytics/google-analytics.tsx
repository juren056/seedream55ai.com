import { useEffect } from 'react';
import { useLocation } from '@tanstack/react-router';

import { classifyAnalyticsTraffic } from '@/lib/analytics-traffic';
import {
  initializeGoogleAnalytics,
  type AnalyticsWindow,
} from '@/lib/google-analytics';

// Public config arrives after hydration: React-inserted inline scripts are
// inert. Initialize in an effect before loading Google's asynchronous script.
export function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  useEffect(() => {
    let traffic: 'internal' | undefined;
    try {
      traffic = classifyAnalyticsTraffic(
        pathname,
        window.location.search,
        sessionStorage
      );
    } catch {
      /* Storage can be restricted by browser privacy settings. */
    }
    const clarityWindow = window as typeof window & {
      clarity?: (...args: unknown[]) => void;
    };
    if (traffic) clarityWindow.clarity?.('set', 'traffic_type', traffic);
    if (
      !initializeGoogleAnalytics(
        window as AnalyticsWindow,
        measurementId,
        traffic
      )
    )
      return;
    if (document.getElementById('ga-loader')) return;
    const script = document.createElement('script');
    script.id = 'ga-loader';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId.trim())}`;
    document.head.appendChild(script);
  }, [measurementId, pathname]);
  return null;
}
