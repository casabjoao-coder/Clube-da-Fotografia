import { prisma } from "@/lib/prisma";
import {
  buildContractCycles,
  calculateContractEndDate,
  createOrder,
  cancelOrder,
  processCycleTurnover,
  type OrderStatus,
  type PlanRuleSet,
  type SubscriptionStatus
} from "@/lib/domain/subscription-rules";

export async function createSubscriptionFromPlan(params: {
  userId: string;
  planId: string;
  startsAt: Date;
}) {
  const plan = await prisma.plan.findUnique({
    where: {
      id: params.planId
    },
    include: {
      monthlyAllowance: true,
      duration: true
    }
  });

  if (!plan) {
    throw new Error("Plano não encontrado.");
  }

  const ruleSet: PlanRuleSet = {
    planId: plan.id,
    commercialName: plan.commercialName,
    monthlyPhotoAllowance: plan.monthlyAllowance.photoLimit,
    durationInMonths: plan.duration.months,
    allowRollover: plan.allowRollover,
    releaseAllCreditsUpfront: plan.releaseAllCreditsUpfront
  };

  const cycles = buildContractCycles(ruleSet, params.startsAt);
  const endsAt = calculateContractEndDate(params.startsAt, plan.duration.months);
  const firstCycle = cycles[0];

  return prisma.$transaction(async (tx) => {
    const subscription = await tx.subscription.create({
      data: {
        userId: params.userId,
        planId: plan.id,
        status: "ATIVA",
        startsAt: params.startsAt,
        endsAt,
        totalCycles: plan.duration.months,
        currentCycleNumber: 1,
        currentAvailablePhotos: firstCycle.remainingPhotos,
        currentUsedPhotos: 0,
        cycles: {
          create: cycles.map((cycle, index) => ({
            cycleNumber: cycle.cycleNumber,
            startsAt: cycle.startsAt,
            endsAt: cycle.endsAt,
            status: index === 0 ? "ATIVO" : "AGENDADO",
            grantedPhotos: cycle.grantedPhotos,
            remainingPhotos: cycle.remainingPhotos,
            processedAt: index === 0 ? new Date() : null
          }))
        },
        ledgerEntries: {
          create: {
            type: "FRANQUIA_LIBERADA",
            quantity: firstCycle.grantedPhotos,
            occurredAt: new Date(),
            description: "Franquia inicial liberada no momento da ativação.",
            balanceAfter: firstCycle.remainingPhotos
          }
        },
        auditLogs: {
          create: {
            actorUserId: params.userId,
            event: "subscription.created",
            details: {
              planId: plan.id,
              startsAt: params.startsAt.toISOString(),
              endsAt: endsAt.toISOString()
            }
          }
        }
      }
    });

    return subscription;
  });
}

export async function advanceSubscriptionCycle(subscriptionId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: {
      id: subscriptionId
    },
    include: {
      plan: {
        include: {
          monthlyAllowance: true,
          duration: true
        }
      },
      cycles: {
        orderBy: {
          cycleNumber: "asc"
        }
      }
    }
  });

  if (!subscription) {
    throw new Error("Assinatura não encontrada.");
  }

  const currentCycle = subscription.cycles.find(
    (cycle) => cycle.cycleNumber === subscription.currentCycleNumber
  );
  const nextCycle = subscription.cycles.find(
    (cycle) => cycle.cycleNumber === subscription.currentCycleNumber + 1
  );

  if (!currentCycle || !nextCycle) {
    throw new Error("Não há próximo ciclo para processar.");
  }

  const transition = processCycleTurnover({
    plan: {
      planId: subscription.plan.id,
      commercialName: subscription.plan.commercialName,
      monthlyPhotoAllowance: subscription.plan.monthlyAllowance.photoLimit,
      durationInMonths: subscription.plan.duration.months,
      allowRollover: subscription.plan.allowRollover,
      releaseAllCreditsUpfront: subscription.plan.releaseAllCreditsUpfront
    },
    previousCycle: {
      cycleNumber: currentCycle.cycleNumber,
      startsAt: currentCycle.startsAt,
      endsAt: currentCycle.endsAt,
      grantedPhotos: currentCycle.grantedPhotos,
      rolloverReceived: currentCycle.rolloverReceived,
      usedPhotos: currentCycle.usedPhotos,
      refundedPhotos: currentCycle.refundedPhotos,
      expiredPhotos: currentCycle.expiredPhotos,
      remainingPhotos: currentCycle.remainingPhotos,
      isClosed: currentCycle.status !== "ATIVO"
    },
    nextCycle: {
      cycleNumber: nextCycle.cycleNumber,
      startsAt: nextCycle.startsAt,
      endsAt: nextCycle.endsAt,
      grantedPhotos: nextCycle.grantedPhotos,
      rolloverReceived: nextCycle.rolloverReceived,
      usedPhotos: nextCycle.usedPhotos,
      refundedPhotos: nextCycle.refundedPhotos,
      expiredPhotos: nextCycle.expiredPhotos,
      remainingPhotos: nextCycle.remainingPhotos,
      isClosed: nextCycle.status !== "ATIVO" && nextCycle.status !== "AGENDADO"
    },
    processedAt: new Date()
  });

  return prisma.$transaction(async (tx) => {
    await tx.subscriptionCycle.update({
      where: {
        id: currentCycle.id
      },
      data: {
        status: transition.previousCycle?.expiredPhotos ? "EXPIRADO" : "ENCERRADO",
        expiredPhotos: transition.previousCycle?.expiredPhotos ?? 0,
        remainingPhotos: transition.previousCycle?.remainingPhotos ?? 0,
        processedAt: new Date()
      }
    });

    await tx.subscriptionCycle.update({
      where: {
        id: nextCycle.id
      },
      data: {
        status: "ATIVO",
        rolloverReceived: transition.nextCycle.rolloverReceived,
        remainingPhotos: transition.nextCycle.remainingPhotos,
        processedAt: new Date()
      }
    });

    await tx.subscription.update({
      where: {
        id: subscription.id
      },
      data: {
        currentCycleNumber: nextCycle.cycleNumber,
        currentAvailablePhotos: transition.nextCycle.remainingPhotos,
        currentUsedPhotos: 0,
        rolloverBalance: transition.nextCycle.rolloverReceived,
        lastCycleProcessedAt: new Date()
      }
    });

    await tx.ledgerEntry.createMany({
      data: transition.movements.map((movement) => ({
        subscriptionId: subscription.id,
        cycleId: movement.cycleNumber === nextCycle.cycleNumber ? nextCycle.id : currentCycle.id,
        type: mapLedgerType(movement.type),
        quantity: movement.quantity,
        occurredAt: movement.occurredAt,
        description: movement.description,
        balanceAfter: movement.balanceAfter
      }))
    });
  });
}

export async function createRevelationOrder(params: {
  subscriptionId: string;
  photoCount: number;
  notes?: string;
}) {
  const subscription = await prisma.subscription.findUnique({
    where: {
      id: params.subscriptionId
    },
    include: {
      user: true
    }
  });

  if (!subscription) {
    throw new Error("Assinatura não encontrada.");
  }

  const cycle = await prisma.subscriptionCycle.findFirst({
    where: {
      subscriptionId: subscription.id,
      cycleNumber: subscription.currentCycleNumber
    }
  });

  if (!cycle) {
    throw new Error("Ciclo atual não encontrado.");
  }

  const orderNumber = `${Date.now()}`;
  const result = createOrder({
    subscription: {
      subscriptionId: subscription.id,
      startsAt: subscription.startsAt,
      endsAt: subscription.endsAt,
      status: mapSubscriptionStatus(subscription.status),
      totalCycles: subscription.totalCycles,
      currentCycleNumber: subscription.currentCycleNumber,
      currentAvailablePhotos: subscription.currentAvailablePhotos,
      currentUsedPhotos: subscription.currentUsedPhotos
    },
    cycle: {
      cycleNumber: cycle.cycleNumber,
      startsAt: cycle.startsAt,
      endsAt: cycle.endsAt,
      grantedPhotos: cycle.grantedPhotos,
      rolloverReceived: cycle.rolloverReceived,
      usedPhotos: cycle.usedPhotos,
      refundedPhotos: cycle.refundedPhotos,
      expiredPhotos: cycle.expiredPhotos,
      remainingPhotos: cycle.remainingPhotos,
      isClosed: cycle.status !== "ATIVO"
    },
    order: {
      orderNumber,
      photoCount: params.photoCount,
      status: "aguardando-envio",
      notes: params.notes
    },
    createdAt: new Date()
  });

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId: subscription.userId,
        subscriptionId: subscription.id,
        cycleId: cycle.id,
        photoCount: params.photoCount,
        deductedPhotoCount: params.photoCount,
        notes: params.notes
      }
    });

    await tx.subscriptionCycle.update({
      where: {
        id: cycle.id
      },
      data: {
        usedPhotos: result.cycle.usedPhotos,
        remainingPhotos: result.cycle.remainingPhotos
      }
    });

    await tx.subscription.update({
      where: {
        id: subscription.id
      },
      data: {
        currentAvailablePhotos: result.subscription.currentAvailablePhotos,
        currentUsedPhotos: result.subscription.currentUsedPhotos
      }
    });

    await tx.ledgerEntry.create({
      data: {
        subscriptionId: subscription.id,
        cycleId: cycle.id,
        type: "FOTOS_UTILIZADAS",
        quantity: result.movement.quantity,
        occurredAt: result.movement.occurredAt,
        description: result.movement.description,
        balanceAfter: result.movement.balanceAfter,
        referenceType: "ORDER",
        referenceId: order.id
      }
    });

    return order;
  });
}

export async function cancelRevelationOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: {
      id: orderId
    },
    include: {
      subscription: true,
      cycle: true
    }
  });

  if (!order) {
    throw new Error("Pedido não encontrado.");
  }

  const result = cancelOrder({
    cycle: {
      cycleNumber: order.cycle.cycleNumber,
      startsAt: order.cycle.startsAt,
      endsAt: order.cycle.endsAt,
      grantedPhotos: order.cycle.grantedPhotos,
      rolloverReceived: order.cycle.rolloverReceived,
      usedPhotos: order.cycle.usedPhotos,
      refundedPhotos: order.cycle.refundedPhotos,
      expiredPhotos: order.cycle.expiredPhotos,
      remainingPhotos: order.cycle.remainingPhotos,
      isClosed: order.cycle.status !== "ATIVO"
    },
    orderPhotoCount: order.photoCount,
    orderStatusBeforeCancel: mapOrderStatus(order.status),
    cycleAlreadyClosed: order.cycle.status !== "ATIVO",
    canceledAt: new Date()
  });

  return prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: {
        id: order.id
      },
      data: {
        status: "CANCELADO",
        canceledAt: new Date()
      }
    });

    if (result.shouldRefund && result.movement) {
      await tx.subscriptionCycle.update({
        where: {
          id: order.cycle.id
        },
        data: {
          refundedPhotos: result.cycle.refundedPhotos,
          usedPhotos: result.cycle.usedPhotos,
          remainingPhotos: result.cycle.remainingPhotos
        }
      });

      await tx.subscription.update({
        where: {
          id: order.subscription.id
        },
        data: {
          currentAvailablePhotos: result.cycle.remainingPhotos,
          currentUsedPhotos: result.cycle.usedPhotos
        }
      });

      await tx.ledgerEntry.create({
        data: {
          subscriptionId: order.subscription.id,
          cycleId: order.cycle.id,
          type: "ESTORNO",
          quantity: result.movement.quantity,
          occurredAt: result.movement.occurredAt,
          description: result.movement.description,
          balanceAfter: result.movement.balanceAfter,
          referenceType: "ORDER",
          referenceId: order.id
        }
      });
    }
  });
}

function mapLedgerType(type: string) {
  switch (type) {
    case "franquia-mensal-liberada":
      return "FRANQUIA_LIBERADA";
    case "fotos-expiradas":
      return "FOTOS_EXPIRADAS";
    case "renovacao":
      return "RENOVACAO";
    default:
      return "AJUSTE_MANUAL";
  }
}

function mapOrderStatus(status: string): OrderStatus {
  switch (status) {
    case "AGUARDANDO_ENVIO":
      return "aguardando-envio";
    case "AGUARDANDO_CONFIRMACAO":
      return "aguardando-confirmacao";
    case "EM_PRODUCAO":
      return "em-producao";
    case "PRONTO":
      return "pronto";
    case "ENTREGUE":
      return "entregue";
    default:
      return "cancelado";
  }
}

function mapSubscriptionStatus(status: string): SubscriptionStatus {
  switch (status) {
    case "PENDENTE":
      return "pendente";
    case "ATIVA":
      return "ativa";
    case "PAUSADA":
      return "pausada";
    case "VENCIDA":
      return "vencida";
    default:
      return "cancelada";
  }
}
