export type CheckoutProduct = {
  productId: string;
  productName: string;
  priceInCents: number;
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
