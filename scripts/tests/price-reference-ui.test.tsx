import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';

registerHooks({
  load(url, context, next) {
    return url.endsWith('.css')
      ? { format: 'module', source: '', shortCircuit: true }
      : next(url, context);
  },
});
const { ReferencePrice, CurrencyNotice } =
  await import('../../src/blocks/price-reference');

const client = new QueryClient();
const date = new Date().toISOString().slice(0, 10);
client.setQueryData(['price-reference'], {
  country: 'HK',
  rates: { USD: 1, HKD: 7.8 },
  dates: { HKD: date },
});
function render(node: React.ReactNode) {
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>{node}</QueryClientProvider>
  );
}
const estimate = render(<ReferencePrice cents={99} compact estimateOnly />);
const purchase = render(<ReferencePrice cents={99} />);
const checkout = render(<ReferencePrice cents={799} usdFirst />);
assert(estimate.includes('HKD'));
assert(estimate.includes('USD equivalent only'));
assert(!estimate.includes('Charged in USD'));
assert(purchase.includes('Charged in USD'));
const visibleCheckout = checkout.replace(/<[^>]*>/g, '');
assert(
  visibleCheckout.indexOf('USD') < visibleCheckout.indexOf('HKD'),
  'Payable USD amount is primary at checkout'
);
assert(
  render(<CurrencyNotice recurring />).includes('Subscriptions renew in USD')
);
console.log(
  'PASS: actual price UI separates credit-equivalent estimates from cash purchases, USD checkout hierarchy and recurring disclosure.'
);
