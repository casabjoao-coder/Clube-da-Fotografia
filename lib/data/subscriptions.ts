import { prisma } from "@/lib/prisma";

export async function listClientSubscriptions(userId: string) {
  return prisma.subscription.findMany({
    where: {
      userId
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
      },
      orders: {
        include: {
          cycle: true
        },
        orderBy: {
          createdAt: "desc"
        }
      },
      ledgerEntries: {
        include: {
          cycle: true
        },
        orderBy: {
          occurredAt: "desc"
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });
}

export async function listAdminSubscriptions() {
  return prisma.subscription.findMany({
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
      createdAt: "desc"
    }
  });
}
