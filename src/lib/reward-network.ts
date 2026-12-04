import { isIP } from 'node:net';

/** Group IPv6 privacy addresses by /64; keep IPv4 and legacy opaque keys exact. */
export function rewardNetwork(ip: string) {
  if (isIP(ip) !== 6) return ip;
  const normalized = new URL(`http://[${ip}]/`).hostname.slice(1, -1);
  const [left, right = ''] = normalized.split('::');
  const a = left ? left.split(':') : [];
  const b = right ? right.split(':') : [];
  return (
    [...a, ...Array(8 - a.length - b.length).fill('0'), ...b]
      .slice(0, 4)
      .map((part) => part.padStart(4, '0'))
      .join(':') + '::/64'
  );
}
