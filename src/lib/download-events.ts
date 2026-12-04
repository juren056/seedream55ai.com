export const DOWNLOAD_PAYMENT_REQUIRED = 'seedream:download-payment-required';
export function notifyDownloadLimit() {
  if (typeof window !== 'undefined')
    window.dispatchEvent(new Event(DOWNLOAD_PAYMENT_REQUIRED));
}
