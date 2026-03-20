import { prisma } from "@/lib/prisma";

export async function listPlans() {
  return prisma.plan.findMany({
    where: {
      status: "ATIVO"
    },
    include: {
      monthlyAllowance: true,
      duration: true
    },
    orderBy: [
      {
        monthlyAllowance: {
          photoLimit: "asc"
        }
      },
      {
        duration: {
          months: "asc"
        }
      }
    ]
  });
}

export async function listAdminPlans() {
  return prisma.plan.findMany({
    include: {
      monthlyAllowance: true,
      duration: true
    },
    orderBy: {
      createdAt: "desc"
    }
  });
}

export async function getPlanCatalog() {
  const plans = await listPlans();

  return plans.map((plan) => ({
    id: plan.id,
    commercialName: plan.commercialName,
    monthlyPhotoAllowance: plan.monthlyAllowance.photoLimit,
    durationInMonths: plan.duration.months,
    totalPriceInCents: plan.totalPriceInCents,
    equivalentMonthlyPriceInCents: plan.equivalentMonthlyPriceInCents,
    expirationPolicy: plan.expirationPolicy,
    allowRollover: plan.allowRollover
  }));
}
