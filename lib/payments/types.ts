export type PagBankRecurringCheckoutPayload = {
  referenceCode: string;
  planName: string;
  amountInCents: number;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  metadata?: Record<string, unknown>;
};

export type RecurringCheckoutIntent = {
  provider: "PAGBANK";
  checkoutUrl: string;
  providerCheckoutId: string;
  providerSubscriptionId?: string;
  expiresAt?: Date | null;
  rawResponse: Record<string, unknown>;
};
