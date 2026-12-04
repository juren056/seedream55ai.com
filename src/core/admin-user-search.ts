import { isIP } from 'node:net';
import { inArray, or, sql, type SQL } from 'drizzle-orm';

import { db } from '@/core/db';
import { envConfigs } from '@/config';
import { user, userRegistrationLocation } from '@/config/db/schema';

const fold = (value: string) =>
  value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
let regions: Array<{ code: string; names: string[] }> | undefined;
export function matchingCountryCodes(search: string) {
  const term = fold(search);
  if (/^[a-z]{2}$/.test(term))
    return [term === 'uk' ? 'GB' : term.toUpperCase()];
  if (!regions) {
    const labels = ['en', 'zh', 'ja', 'es'].map(
      (locale) => new Intl.DisplayNames([locale], { type: 'region' })
    );
    regions = [];
    for (let a = 65; a <= 90; a++)
      for (let b = 65; b <= 90; b++) {
        const code = String.fromCharCode(a, b);
        if (['XX', 'ZZ'].includes(code) || labels[0].of(code) === code)
          continue;
        regions.push({
          code,
          names: labels.map((label) => fold(label.of(code) || code)),
        });
      }
  }
  return regions
    .filter((region) => region.names.some((name) => name.includes(term)))
    .map((region) => region.code);
}

function ipNumber(address: string): { bits: number; value: bigint } | null {
  const family = isIP(address);
  if (family === 4)
    return {
      bits: 32,
      value: address
        .split('.')
        .reduce((n, part) => (n << 8n) | BigInt(part), 0n),
    };
  if (family !== 6 || address.includes('%')) return null;
  const normalized = new URL(`http://[${address}]/`).hostname.slice(1, -1);
  const [left, right = ''] = normalized.split('::');
  const a = left ? left.split(':') : [],
    b = right ? right.split(':') : [];
  const parts = [...a, ...Array(8 - a.length - b.length).fill('0'), ...b];
  return {
    bits: 128,
    value: parts.reduce((n, part) => (n << 16n) | BigInt('0x' + part), 0n),
  };
}

export function ipSearchMatcher(
  search: string
): ((ip: string | null) => boolean) | null {
  const [address, prefix, extra] = search.split('/');
  const parsed = ipNumber(address);
  if (!parsed || extra !== undefined) return null;
  if (prefix !== undefined && !/^\d{1,3}$/.test(prefix)) return null;
  const bits = prefix === undefined ? parsed.bits : Number(prefix);
  if (bits < 0 || bits > parsed.bits) return null;
  const shift = BigInt(parsed.bits - bits),
    network = parsed.value >> shift;
  return (ip) => {
    const candidate = ipNumber(ip || '');
    return Boolean(
      candidate &&
      candidate.bits === parsed.bits &&
      candidate.value >> shift === network
    );
  };
}

/** Invoke only after admin.users.read authorization. No policy/abuse data is searched. */
export async function adminUserSearch(
  search: string
): Promise<SQL | undefined> {
  const input = search.trim().slice(0, 256);
  if (!input) return undefined;
  const scoped = input.match(
    /^(country|国家|国|pa[ií]s|id|ip|email|name):\s*(.*)$/iu
  );
  const mode = scoped
    ? /^(country|国家|国|pa[ií]s)$/iu.test(scoped[1])
      ? 'country'
      : scoped[1].toLowerCase()
    : '';
  const term = scoped ? scoped[2].trim() : input;
  if (!term) return sql`1=0`;
  const pattern = `%${term.replace(/[\\%_]/g, '\\$&')}%`;
  const matchesIp = ipSearchMatcher(term);
  const fields =
    mode === 'id'
      ? [user.id]
      : mode === 'email'
        ? [user.email]
        : mode === 'name'
          ? [user.name]
          : mode === 'country'
            ? []
            : mode === 'ip'
              ? matchesIp
                ? []
                : [userRegistrationLocation.ipAddress]
              : [
                  user.name,
                  user.email,
                  user.id,
                  ...(!matchesIp ? [userRegistrationLocation.ipAddress] : []),
                ];
  const conditions: SQL[] = fields.map(
    (column) => sql`${column} LIKE ${pattern} ESCAPE ${'\\'}`
  );
  const codes = !mode || mode === 'country' ? matchingCountryCodes(term) : [];
  if (codes.length)
    conditions.push(
      ['d1', 'sqlite', 'turso'].includes(envConfigs.database_provider)
        ? sql`${userRegistrationLocation.countryCode} IN (SELECT value FROM json_each(${JSON.stringify(codes)}))`
        : inArray(userRegistrationLocation.countryCode, codes)
    );
  if (matchesIp && (!mode || mode === 'ip')) {
    const rows = await db()
      .select({
        userId: userRegistrationLocation.userId,
        ip: userRegistrationLocation.ipAddress,
      })
      .from(userRegistrationLocation);
    const ids = rows
      .filter((row: { userId: string; ip: string | null }) => matchesIp(row.ip))
      .map((row: { userId: string }) => row.userId);
    if (ids.length)
      conditions.push(
        ['d1', 'sqlite', 'turso'].includes(envConfigs.database_provider)
          ? sql`${user.id} IN (SELECT value FROM json_each(${JSON.stringify(ids)}))`
          : inArray(user.id, ids)
      );
  }
  return or(...conditions) || sql`1=0`;
}
