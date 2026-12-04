export type AnalyticsWindow = {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  initializedGa4Ids?: Set<string>;
  pendingFunnelEvents?: {
    event: string;
    params: Record<string, string | number | boolean>;
  }[];
};

export function initializeGoogleAnalytics(
  target: AnalyticsWindow,
  measurementId: string,
  trafficType?: 'internal',
  ignoreReferrer = false
): boolean {
  const id = measurementId.trim();
  if (!/^G-[A-Z0-9]+$/.test(id)) return false;
  target.dataLayer ??= [];
  target.gtag ??= function (..._args: unknown[]) {
    // gtag's queue requires the native Arguments object used by Google's
    // installation snippet; a rest-parameter array is not equivalent.
    target.dataLayer!.push(arguments);
  };
  target.initializedGa4Ids ??= new Set();
  if (!target.initializedGa4Ids.has(id)) {
    target.initializedGa4Ids.add(id);
    target.gtag('js', new Date());
    // Enhanced measurement owns History API page views. An additional manual
    // page_view would double-count navigation.
    const config = {
      ...(trafficType ? { traffic_type: trafficType } : {}),
      ...(ignoreReferrer ? { ignore_referrer: true } : {}),
    };
    if (Object.keys(config).length) target.gtag('config', id, config);
    else target.gtag('config', id);
  }
  if (trafficType) target.gtag('set', { traffic_type: trafficType });
  for (const queued of target.pendingFunnelEvents?.splice(0) || []) {
    target.gtag('event', queued.event, queued.params);
  }
  return true;
}
