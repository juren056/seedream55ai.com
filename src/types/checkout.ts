import type { WelcomeOfferView } from '@/lib/welcome-offer';

export type CheckoutProduct = {
  productId: string;
  productName: string;
  priceInCents: number;
  listPriceInCents?: number;
  offer?: WelcomeOfferView;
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
