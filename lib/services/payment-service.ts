import { prisma } from "@/lib/prisma";
import { createPagBankRecurringCheckout } from "@/lib/payments/pagbank";
import type { Prisma } from "@prisma/client";

export async function createSubscriptionCheckout(params: {
  userId: string;
  planId: string;
}) {
  const user = await prisma.user.findUnique({
    where: {
      id: params.userId
    }
  });

  if (!user) {
    throw new Error("Usuário não encontrado.");
  }

  const plan = await prisma.plan.findUnique({
    where: {
      id: params.planId
    },
    include: {
      monthlyAllowance: true,
      duration: true
    }
  });

  if (!plan || plan.status !== "ATIVO") {
    throw new Error("Plano não encontrado ou inativo.");
  }

  const existingOpenPayment = await prisma.payment.findFirst({
    where: {
      userId: user.id,
      kind: "ASSINATURA",
      status: {
        in: ["RASCUNHO", "AGUARDANDO_PAGAMENTO"]
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  if (existingOpenPayment?.checkoutUrl) {
    return existingOpenPayment;
  }

  const referenceCode = `sub-${Date.now()}-${user.id.slice(0, 6)}`;

  const checkout = await createPagBankRecurringCheckout({
    referenceCode,
    planName: plan.commercialName,
    amountInCents: plan.totalPriceInCents,
    customer: {
      name: user.fullName,
      email: user.email,
      phone: user.phone
    },
    metadata: {
      userId: user.id,
      planId: plan.id,
      monthlyAllowance: plan.monthlyAllowance.photoLimit,
      durationInMonths: plan.duration.months
    }
  });

  return prisma.payment.create({
    data: {
      userId: user.id,
      provider: "PAGBANK",
      kind: "ASSINATURA",
      status: "AGUARDANDO_PAGAMENTO",
      recurringStatus: "PENDENTE",
      amountInCents: plan.totalPriceInCents,
      description: `Assinatura do plano ${plan.commercialName}`,
      referenceCode,
      providerCheckoutId: checkout.providerCheckoutId,
      providerSubscriptionId: checkout.providerSubscriptionId,
      checkoutUrl: checkout.checkoutUrl,
      expiresAt: checkout.expiresAt ?? undefined,
      metadata: checkout.rawResponse as Prisma.InputJsonValue
    }
  });
}

export async function handlePagBankWebhookEvent(params: {
  payload: Record<string, unknown>;
  eventType: string;
  providerEventId?: string;
}) {
  const referenceCode =
    typeof params.payload.reference_code === "string"
      ? params.payload.reference_code
      : typeof params.payload.referenceCode === "string"
        ? params.payload.referenceCode
        : null;

  const payment = referenceCode
    ? await prisma.payment.findUnique({
        where: {
          referenceCode
        }
      })
    : null;

  await prisma.paymentWebhookEvent.create({
    data: {
      paymentId: payment?.id,
      provider: "PAGBANK",
      providerEventId: params.providerEventId,
      eventType: params.eventType,
      payload: params.payload as Prisma.InputJsonValue,
      processedAt: new Date()
    }
  });

  return payment;
}
