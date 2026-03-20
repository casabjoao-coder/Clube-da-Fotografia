import type {
  PagBankRecurringCheckoutPayload,
  RecurringCheckoutIntent
} from "@/lib/payments/types";

function getBaseUrl() {
  return process.env.APP_URL ?? "http://localhost:3000";
}

export async function createPagBankRecurringCheckout(
  payload: PagBankRecurringCheckoutPayload
): Promise<RecurringCheckoutIntent> {
  const checkoutId = `pagbank-checkout-${payload.referenceCode}`;

  return {
    provider: "PAGBANK",
    checkoutUrl: `${getBaseUrl()}/pagamentos/simulacao/${payload.referenceCode}`,
    providerCheckoutId: checkoutId,
    providerSubscriptionId: undefined,
    expiresAt: null,
    rawResponse: {
      simulated: true,
      checkoutId,
      payload
    }
  };
}
