import { ShieldCheck } from 'lucide-react';

import { m } from '@/paraglide/messages.js';

import '@/styles/payment-trust.css';

const paymentMarks = [
  ['visa', 'Visa'],
  ['master', 'Mastercard'],
  ['alipay', 'Alipay'],
  ['wechatpay', 'WeChat Pay'],
  ['apple_pay', 'Apple Pay'],
  ['stripe_link', 'Link'],
  ['american_express', 'American Express'],
  ['unionpay', 'UnionPay'],
  ['jcb', 'JCB'],
  ['cartes_bancaires', 'Cartes Bancaires'],
  ['bancontact', 'Bancontact'],
  ['eps', 'EPS'],
  ['kakao_pay', 'Kakao Pay'],
  ['naver_pay', 'Naver Pay'],
  ['payco', 'PAYCO'],
  ['samsung_pay', 'Samsung Pay'],
  ['mbway', 'MB WAY'],
] as const;

/** Informational marks only; checkout determines method eligibility. */
export function PaymentTrust() {
  return (
    <aside className="payment-trust" aria-label={m['payment_trust.title']()}>
      <div className="payment-trust-heading">
        <ShieldCheck size={18} aria-hidden="true" />
        <span>{m['payment_trust.title']()}</span>
        <span className="payment-trust-provider">Stripe</span>
      </div>
      <div className="payment-trust-marks">
        {paymentMarks.map(([file, name]) => (
          <img
            key={file}
            src={`/images/payment-methods/${file}.svg`}
            alt={name}
            title={name}
            width={58}
            height={36}
            loading="lazy"
            decoding="async"
          />
        ))}
      </div>
    </aside>
  );
}
