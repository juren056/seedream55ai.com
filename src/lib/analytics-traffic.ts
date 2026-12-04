const KEY = 'seedream:internal-analytics-session';
type TrafficStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function classifyAnalyticsTraffic(
  pathname: string,
  search: string,
  storage?: TrafficStorage
) {
  const query = new URLSearchParams(search);
  const internal =
    /^\/(?:(?:zh|ja|es)\/)?(?:admin|demos)(?:\/|$)/.test(pathname) ||
    query.get('qa') === '1' ||
    (query.get('utm_source') === 'release_acceptance' &&
      query.get('utm_medium') === 'qa');
  try {
    if (internal) storage?.setItem(KEY, '1');
    return internal || storage?.getItem(KEY) === '1' ? 'internal' : undefined;
  } catch {
    return internal ? 'internal' : undefined;
  }
}
