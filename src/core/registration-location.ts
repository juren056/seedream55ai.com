import { AsyncLocalStorage } from 'node:async_hooks';
import { isIP } from 'node:net';

export type RegistrationLocation = {
  countryCode: string | null;
  ipAddress: string | null;
};
const context = new AsyncLocalStorage<RegistrationLocation>();
/** The server entry alone supplies trusted edge metadata; never read client form fields. */
export function withRegistrationLocation<T>(
  country: string,
  ip: string | null,
  action: () => T
): T {
  const code = country.toUpperCase();
  return context.run(
    {
      countryCode: /^[A-Z]{2}$/.test(code) && code !== 'XX' ? code : null,
      ipAddress: ip && isIP(ip) ? ip : null,
    },
    action
  );
}
export function registrationLocation() {
  return context.getStore() ?? { countryCode: null, ipAddress: null };
}
