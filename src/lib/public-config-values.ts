/** Public integration identifiers are never email addresses or private credentials. */
const publicIdentifierKeys = new Set([
  'turnstile_site_key',
  'google_client_id',
  'google_analytics_id',
  'crisp_website_id',
  'tawk_property_id',
  'tawk_widget_id',
]);

export function isTurnstileSiteKey(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{20,100}$/.test(value);
}

export function isPublishableConfigValue(name: string, value: string): boolean {
  if (!value) return true;
  if (name === 'turnstile_site_key') return isTurnstileSiteKey(value);
  return !publicIdentifierKeys.has(name) || !value.includes('@');
}

export function validatePublicConfigValues(configs: Record<string, string>) {
  for (const [name, value] of Object.entries(configs)) {
    if (!isPublishableConfigValue(name, value)) {
      throw new Error(`Invalid public integration identifier: ${name}`);
    }
  }
}
