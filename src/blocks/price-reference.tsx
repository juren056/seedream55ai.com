import { m } from '@/paraglide/messages.js';
import { usePriceReference } from '@/hooks/use-price-reference';
import { FitPrice } from '@/components/fit-price';

import '@/styles/price-reference.css';

/** A display-only conversion. Dollar amounts always remain the checkout contract. */
export function ReferencePrice({
  cents,
  compact = false,
  usdFirst = false,
  estimateOnly = false,
  period,
}: {
  cents: number;
  compact?: boolean;
  usdFirst?: boolean;
  estimateOnly?: boolean;
  period?: string;
}) {
  const price = usePriceReference();
  return (
    <span
      className={
        compact ? 'reference-price reference-price-inline' : 'reference-price'
      }
      data-reference-currency={price.currency}
    >
      <span
        className={
          period
            ? 'reference-price-main seedream-price-line'
            : 'reference-price-main'
        }
      >
        {compact ? (
          usdFirst ? (
            price.usd(cents)
          ) : (
            price.format(cents)
          )
        ) : period ? (
          <span className="reference-price-value">
            <FitPrice>
              {usdFirst ? price.usd(cents) : price.format(cents)}
            </FitPrice>
          </span>
        ) : (
          <FitPrice>
            {usdFirst ? price.usd(cents) : price.format(cents)}
          </FitPrice>
        )}
        {period && (
          <span data-price-period className="seedream-price-period">
            /{period}
          </span>
        )}
      </span>
      {price.local && (
        <small>
          {usdFirst ? price.format(cents) : price.usd(cents)} ·{' '}
          {estimateOnly
            ? m['price_reference.usd_reference']()
            : m['price_reference.usd_settlement']()}
        </small>
      )}
      {!price.local && !compact && (
        <small>
          {estimateOnly
            ? m['price_reference.usd_reference']()
            : m['price_reference.usd_settlement']()}
        </small>
      )}
    </span>
  );
}
export function CurrencyNotice({
  selector = false,
  recurring = false,
}: {
  selector?: boolean;
  recurring?: boolean;
}) {
  const price = usePriceReference();
  return (
    <div className="reference-currency-note">
      {selector && (
        <label>
          {m['price_reference.currency']()}{' '}
          <select
            aria-label={m['price_reference.currency']()}
            value={price.preference}
            onChange={(e) => price.choose(e.target.value)}
          >
            <option value="auto">{m['price_reference.auto']()}</option>
            {price.preference !== 'auto' &&
              !price.choices.includes(price.preference) && (
                <option value={price.preference}>{price.preference}</option>
              )}
            {price.choices.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </label>
      )}
      <p>
        {m['price_reference.disclaimer']()}
        {recurring && <> {m['price_reference.recurring']()}</>}
      </p>
      {price.unavailable && (
        <p role="status">{m['price_reference.unavailable']()}</p>
      )}
      {price.local && price.date && (
        <small>
          {m['price_reference.rate_date']({ date: price.date })} ·{' '}
          <a
            href="https://frankfurter.dev/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Frankfurter
          </a>
        </small>
      )}
    </div>
  );
}
