import { createFileRoute } from '@tanstack/react-router';

import { getReferenceRates } from '@/core/payment/reference-rates';
import { registrationLocation } from '@/core/registration-location';
import { respData } from '@/lib/resp';

async function GET() {
  const response = respData({
    country: registrationLocation().countryCode,
    ...(await getReferenceRates()),
  });
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Vary', 'CF-IPCountry');
  return response;
}
export const Route = createFileRoute('/api/price-reference')({
  server: { handlers: { GET } },
});
