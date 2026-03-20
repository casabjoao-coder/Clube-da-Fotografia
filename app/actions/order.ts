"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  cancelRevelationOrder,
  createRevelationOrder
} from "@/lib/services/subscription-service";

function getFieldValue(formData: FormData, field: string) {
  return String(formData.get(field) ?? "").trim();
}

export async function createOrderAction(formData: FormData) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/entrar");
  }

  if (session.user.role !== "CLIENTE") {
    redirect("/admin");
  }

  const subscriptionId = getFieldValue(formData, "subscriptionId");
  const photoCount = Number(getFieldValue(formData, "photoCount"));
  const notes = getFieldValue(formData, "notes");

  const subscription = await prisma.subscription.findFirst({
    where: {
      id: subscriptionId,
      userId: session.user.id
    }
  });

  if (!subscription) {
    redirect("/cliente?erro=assinatura-invalida");
  }

  await createRevelationOrder({
    subscriptionId,
    photoCount,
    notes: notes || undefined
  });

  revalidatePath("/cliente");
  redirect("/cliente?sucesso=pedido-criado");
}

export async function cancelOrderAction(formData: FormData) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/entrar");
  }

  if (session.user.role !== "CLIENTE") {
    redirect("/admin");
  }

  const orderId = getFieldValue(formData, "orderId");

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      userId: session.user.id
    }
  });

  if (!order) {
    redirect("/cliente?erro=pedido-invalido");
  }

  await cancelRevelationOrder(orderId);

  revalidatePath("/cliente");
  redirect("/cliente?sucesso=pedido-cancelado");
}
