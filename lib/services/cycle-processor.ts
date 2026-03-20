import { prisma } from "@/lib/prisma";
import { advanceSubscriptionCycle } from "@/lib/services/subscription-service";

export interface CycleProcessingResult {
  processedSubscriptions: number;
  advancedCycles: number;
  expiredSubscriptions: number;
  errors: Array<{
    subscriptionId: string;
    message: string;
  }>;
}

export async function processDueSubscriptionCycles(now = new Date()): Promise<CycleProcessingResult> {
  const result: CycleProcessingResult = {
    processedSubscriptions: 0,
    advancedCycles: 0,
    expiredSubscriptions: 0,
    errors: []
  };

  const subscriptions = await prisma.subscription.findMany({
    where: {
      status: "ATIVA",
      currentCycleNumber: {
        gt: 0
      }
    },
    include: {
      cycles: {
        orderBy: {
          cycleNumber: "asc"
        }
      }
    },
    orderBy: {
      updatedAt: "asc"
    }
  });

  for (const subscription of subscriptions) {
    try {
      let shouldContinue = true;
      let subscriptionAdvanced = false;

      while (shouldContinue) {
        const freshSubscription = await prisma.subscription.findUnique({
          where: {
            id: subscription.id
          },
          include: {
            cycles: {
              orderBy: {
                cycleNumber: "asc"
              }
            }
          }
        });

        if (!freshSubscription || freshSubscription.status !== "ATIVA") {
          shouldContinue = false;
          continue;
        }

        const currentCycle = freshSubscription.cycles.find(
          (cycle) => cycle.cycleNumber === freshSubscription.currentCycleNumber
        );

        if (!currentCycle) {
          shouldContinue = false;
          continue;
        }

        if (currentCycle.endsAt >= now) {
          shouldContinue = false;
          continue;
        }

        if (freshSubscription.currentCycleNumber >= freshSubscription.totalCycles) {
          await prisma.subscription.update({
            where: {
              id: freshSubscription.id
            },
            data: {
              status: "VENCIDA"
            }
          });

          await prisma.auditLog.create({
            data: {
              subscriptionId: freshSubscription.id,
              event: "subscription.expired",
              details: {
                reason: "Contrato finalizado apos o encerramento do ultimo ciclo.",
                processedAt: now.toISOString()
              }
            }
          });

          result.expiredSubscriptions += 1;
          shouldContinue = false;
          continue;
        }

        await advanceSubscriptionCycle(freshSubscription.id);
        subscriptionAdvanced = true;
        result.advancedCycles += 1;
      }

      if (subscriptionAdvanced) {
        result.processedSubscriptions += 1;
      }
    } catch (error) {
      result.errors.push({
        subscriptionId: subscription.id,
        message: error instanceof Error ? error.message : "Erro desconhecido ao processar ciclo."
      });
    }
  }

  return result;
}
