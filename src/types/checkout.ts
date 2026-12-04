import type { RetentionOfferView } from '@/lib/retention-offer';
import type { WelcomeOfferView } from '@/lib/welcome-offer';

export type CheckoutProduct = {
  productId: string;
  productName: string;
  priceInCents: number;
  listPriceInCents?: number;
  offer?: WelcomeOfferView;
  retentionOffer?: RetentionOfferView;
  checkoutExpiresAt?: number;
  currency: string;
  credits: number;
  creditsValidDays?: number;
  recurring: boolean;
  billingInterval?: string;
  creditSchedule?: {
    kind: 'monthly';
    installments: 12;
    monthlyCredits: number;
  };
  prepaidMonths?: number;
  paymentMethods: string[];
};
