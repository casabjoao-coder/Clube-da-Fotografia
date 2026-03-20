"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  extraCreditsSchema,
  monthlyAllowanceSchema,
  planDurationSchema,
  planSchema
} from "@/lib/validations/admin";

export interface AdminActionState {
  success: boolean;
  message: string;
}

const defaultState: AdminActionState = {
  success: false,
  message: ""
};

function getFieldValue(formData: FormData, field: string) {
  return String(formData.get(field) ?? "").trim();
}

function getBooleanValue(formData: FormData, field: string) {
  return formData.get(field) === "on";
}

export async function createMonthlyAllowanceAction(
  _prevState: AdminActionState = defaultState,
  formData: FormData
): Promise<AdminActionState> {
  await requireAdmin();

  const parsed = monthlyAllowanceSchema.safeParse({
    name: getFieldValue(formData, "name"),
    photoLimit: getFieldValue(formData, "photoLimit")
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Não foi possível salvar a franquia."
    };
  }

  await prisma.monthlyAllowance.create({
    data: {
      name: parsed.data.name,
      photoLimit: parsed.data.photoLimit
    }
  });

  revalidatePath("/admin");
  return {
    success: true,
    message: "Franquia mensal cadastrada com sucesso."
  };
}

export async function createPlanDurationAction(
  _prevState: AdminActionState = defaultState,
  formData: FormData
): Promise<AdminActionState> {
  await requireAdmin();

  const parsed = planDurationSchema.safeParse({
    name: getFieldValue(formData, "name"),
    months: getFieldValue(formData, "months")
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Não foi possível salvar a duração."
    };
  }

  await prisma.planDuration.create({
    data: {
      name: parsed.data.name,
      months: parsed.data.months
    }
  });

  revalidatePath("/admin");
  return {
    success: true,
    message: "Duração cadastrada com sucesso."
  };
}

export async function createPlanAction(
  _prevState: AdminActionState = defaultState,
  formData: FormData
): Promise<AdminActionState> {
  await requireAdmin();

  const parsed = planSchema.safeParse({
    commercialName: getFieldValue(formData, "commercialName"),
    monthlyAllowanceId: getFieldValue(formData, "monthlyAllowanceId"),
    durationId: getFieldValue(formData, "durationId"),
    totalPriceInCents: getFieldValue(formData, "totalPriceInCents"),
    equivalentMonthlyPriceInCents: getFieldValue(formData, "equivalentMonthlyPriceInCents"),
    expirationPolicy: getFieldValue(formData, "expirationPolicy"),
    allowRollover: getBooleanValue(formData, "allowRollover"),
    releaseAllCreditsUpfront: getBooleanValue(formData, "releaseAllCreditsUpfront"),
    status: getFieldValue(formData, "status")
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Não foi possível salvar o plano."
    };
  }

  await prisma.plan.create({
    data: parsed.data
  });

  revalidatePath("/admin");
  return {
    success: true,
    message: "Plano comercial cadastrado com sucesso."
  };
}

export async function addExtraCreditsAction(
  _prevState: AdminActionState = defaultState,
  formData: FormData
): Promise<AdminActionState> {
  const adminUser = await requireAdmin();

  const parsed = extraCreditsSchema.safeParse({
    subscriptionId: getFieldValue(formData, "subscriptionId"),
    quantity: getFieldValue(formData, "quantity"),
    description: getFieldValue(formData, "description")
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Não foi possível lançar os créditos extras."
    };
  }

  const subscription = await prisma.subscription.findUnique({
    where: {
      id: parsed.data.subscriptionId
    },
    include: {
      cycles: {
        where: {
          cycleNumber: undefined
        }
      }
    }
  });

  if (!subscription || subscription.status !== "ATIVA") {
    return {
      success: false,
      message: "A assinatura selecionada não está ativa."
    };
  }

  const currentCycle = await prisma.subscriptionCycle.findFirst({
    where: {
      subscriptionId: subscription.id,
      cycleNumber: subscription.currentCycleNumber
    }
  });

  if (!currentCycle || currentCycle.status !== "ATIVO") {
    return {
      success: false,
      message: "Não foi encontrado um ciclo ativo para receber a compra extra."
    };
  }

  const quantity = parsed.data.quantity;
  const balanceAfter = subscription.currentAvailablePhotos + quantity;
  const detail = `Compra extra no ciclo atual: ${parsed.data.description}`;

  await prisma.$transaction([
    prisma.subscription.update({
      where: {
        id: subscription.id
      },
      data: {
        currentAvailablePhotos: balanceAfter
      }
    }),
    prisma.subscriptionCycle.update({
      where: {
        id: currentCycle.id
      },
      data: {
        remainingPhotos: currentCycle.remainingPhotos + quantity
      }
    }),
    prisma.ledgerEntry.create({
      data: {
        subscriptionId: subscription.id,
        cycleId: currentCycle.id,
        type: "AJUSTE_MANUAL",
        quantity,
        description: detail,
        balanceAfter,
        referenceType: "EXTRA_CREDITS"
      }
    }),
    prisma.manualAdjustment.create({
      data: {
        subscriptionId: subscription.id,
        userId: adminUser.id,
        reason: "AJUSTE",
        quantity,
        description: detail
      }
    }),
    prisma.auditLog.create({
      data: {
        actorUserId: adminUser.id,
        subscriptionId: subscription.id,
        event: "subscription.extra_credits_added",
        details: {
          quantity,
          cycleNumber: currentCycle.cycleNumber,
          description: parsed.data.description
        }
      }
    })
  ]);

  revalidatePath("/admin");
  revalidatePath("/cliente");

  return {
    success: true,
    message: "Créditos extras lançados no ciclo atual com sucesso."
  };
}
