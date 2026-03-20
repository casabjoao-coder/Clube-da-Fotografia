import { prisma } from "@/lib/prisma";

export async function getAdminConfigurationData() {
  const [allowances, durations, plans] = await Promise.all([
    prisma.monthlyAllowance.findMany({
      where: {
        isActive: true
      },
      orderBy: {
        photoLimit: "asc"
      }
    }),
    prisma.planDuration.findMany({
      where: {
        isActive: true
      },
      orderBy: {
        months: "asc"
      }
    }),
    prisma.plan.findMany({
      include: {
        monthlyAllowance: true,
        duration: true
      },
      orderBy: {
        createdAt: "desc"
      }
    })
  ]);

  return {
    allowances,
    durations,
    plans
  };
}

export async function getAdminDashboardData() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [
    activeSubscribers,
    pendingOrders,
    planGroups,
    currentMonthEntries,
    nearEndSubscriptions,
    activeSubscriptions
  ] = await Promise.all([
    prisma.subscription.count({
      where: {
        status: "ATIVA"
      }
    }),
    prisma.order.count({
      where: {
        status: {
          in: ["AGUARDANDO_ENVIO", "AGUARDANDO_CONFIRMACAO", "EM_PRODUCAO"]
        }
      }
    }),
    prisma.plan.findMany({
      include: {
        monthlyAllowance: true,
        _count: {
          select: {
            subscriptions: {
              where: {
                status: "ATIVA"
              }
            }
          }
        }
      },
      orderBy: {
        monthlyAllowance: {
          photoLimit: "asc"
        }
      }
    }),
    prisma.ledgerEntry.findMany({
      where: {
        occurredAt: {
          gte: monthStart,
          lt: monthEnd
        }
      },
      select: {
        type: true,
        quantity: true
      }
    }),
    prisma.subscription.findMany({
      where: {
        status: {
          in: ["ATIVA", "PAUSADA"]
        },
        endsAt: {
          gte: now,
          lte: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 30)
        }
      },
      include: {
        user: true,
        plan: true
      },
      orderBy: {
        endsAt: "asc"
      },
      take: 5
    }),
    prisma.subscription.findMany({
      where: {
        status: {
          in: ["ATIVA", "PAUSADA", "PENDENTE"]
        }
      },
      include: {
        user: true,
        plan: {
          include: {
            monthlyAllowance: true,
            duration: true
          }
        }
      },
      orderBy: {
        updatedAt: "desc"
      },
      take: 10
    })
  ]);

  const releasedPhotosInMonth = sumLedger(currentMonthEntries, "FRANQUIA_LIBERADA");
  const usedPhotosInMonth = sumLedger(currentMonthEntries, "FOTOS_UTILIZADAS");
  const expiredPhotosInMonth = sumLedger(currentMonthEntries, "FOTOS_EXPIRADAS");

  return {
    activeSubscribers,
    pendingOrders,
    releasedPhotosInMonth,
    usedPhotosInMonth,
    expiredPhotosInMonth,
    plansByRange: planGroups.map((plan) => ({
      label: `${plan.monthlyAllowance.photoLimit} fotos/mes`,
      total: plan._count.subscriptions
    })),
    subscriptionsNearEnd: nearEndSubscriptions.map((subscription) => ({
      clientName: subscription.user.fullName,
      planName: subscription.plan.commercialName,
      endsAt: subscription.endsAt,
      monthsRemaining: Math.max(
        subscription.totalCycles - subscription.currentCycleNumber,
        0
      )
    })),
    activeSubscriptions: activeSubscriptions.map((subscription) => ({
      id: subscription.id,
      clientName: subscription.user.fullName,
      planName: subscription.plan.commercialName,
      currentCycle: `${subscription.currentCycleNumber} de ${subscription.totalCycles}`,
      availablePhotos: subscription.currentAvailablePhotos,
      status: subscription.status
    }))
  };
}

function sumLedger(
  entries: Array<{ type: string; quantity: number }>,
  type: string
) {
  return entries
    .filter((entry) => entry.type === type)
    .reduce((total, entry) => total + entry.quantity, 0);
}
