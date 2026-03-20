"use server";

import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { createSubscriptionCheckout } from "@/lib/services/payment-service";

function getFieldValue(formData: FormData, field: string) {
  return String(formData.get(field) ?? "").trim();
}

export async function subscribeToPlanAction(formData: FormData) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/cadastro");
  }

  if (session.user.role !== "CLIENTE") {
    redirect("/admin");
  }

  const planId = getFieldValue(formData, "planId");

  if (!planId) {
    redirect("/?erro=plano-invalido");
  }

  const existingSubscription = await prisma.subscription.findFirst({
    where: {
      userId: session.user.id,
      status: {
        in: ["PENDENTE", "ATIVA", "PAUSADA"]
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  if (existingSubscription) {
    redirect("/cliente");
  }

  const payment = await createSubscriptionCheckout({
    userId: session.user.id,
    planId
  });

  if (!payment.checkoutUrl) {
    redirect("/cliente?erro=checkout-indisponivel");
  }

  redirect(payment.checkoutUrl);
}
