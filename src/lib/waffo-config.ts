export const WAFFO_MERCHANT_ID = 'MER_1WoySQYamirLvmMF3sEyiw';
export const WAFFO_STORE_ID = 'STO_2Y1XyC6Sbnp9bSyeXzU1oT';

export function readWaffoConfig(config: Record<string, string>) {
  const merchantId = config.waffo_merchant_id || WAFFO_MERCHANT_ID;
  const storeId = config.waffo_store_id || WAFFO_STORE_ID;
  const environment = config.waffo_environment || 'prod';
  const privateKey = (config.waffo_private_key || '')
    .replace(/\\n/g, '\n')
    .trim();
  const products: Record<string, string> = Object.create(null);
  try {
    const parsed: unknown = JSON.parse(
      config.waffo_product_ids_mapping || '{}'
    );
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      for (const [sku, id] of Object.entries(parsed)) {
        if (
          /^[a-z0-9_]+$/.test(sku) &&
          typeof id === 'string' &&
          /^PROD_[A-Za-z0-9]{22}$/.test(id)
        ) {
          products[sku] = id;
        }
      }
    }
  } catch {
    // An invalid mapping must not make a SKU available for sale.
  }
  if (
    !/^MER_[A-Za-z0-9]{22}$/.test(merchantId) ||
    !/^STO_[A-Za-z0-9]{22}$/.test(storeId) ||
    (environment !== 'prod' && environment !== 'test') ||
    !/^-----BEGIN (?:RSA )?PRIVATE KEY-----[\s\S]+-----END (?:RSA )?PRIVATE KEY-----$/.test(
      privateKey
    )
  )
    return null;

  return { merchantId, storeId, environment, privateKey, products } as const;
}

export function safeWaffoCheckoutUrl(input: string): string {
  const url = new URL(input);
  if (
    url.origin !== 'https://pancake.waffo.ai' ||
    url.username ||
    url.password ||
    !/^\/store\/[^/]+\/checkout\/[^/]+\/?$/.test(url.pathname)
  ) {
    throw new Error('Invalid Waffo checkout URL');
  }
  return url.href;
}
