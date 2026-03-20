import { addDays, addMonths, differenceInCalendarMonths, isAfter, subDays } from "date-fns";

export type SubscriptionStatus =
  | "pendente"
  | "ativa"
  | "pausada"
  | "vencida"
  | "cancelada";

export type OrderStatus =
  | "aguardando-envio"
  | "aguardando-confirmacao"
  | "em-producao"
  | "pronto"
  | "entregue"
  | "cancelado";

export type LedgerType =
  | "franquia-mensal-liberada"
  | "fotos-utilizadas"
  | "fotos-expiradas"
  | "estorno"
  | "bonus-manual"
  | "ajuste-manual"
  | "renovacao"
  | "cancelamento";

export interface PlanRuleSet {
  planId: string;
  commercialName: string;
  monthlyPhotoAllowance: number;
  durationInMonths: number;
  allowRollover: boolean;
  releaseAllCreditsUpfront: boolean;
}

export interface SubscriptionSnapshot {
  subscriptionId: string;
  startsAt: Date;
  endsAt: Date;
  status: SubscriptionStatus;
  totalCycles: number;
  currentCycleNumber: number;
  currentAvailablePhotos: number;
  currentUsedPhotos: number;
}

export interface CycleSnapshot {
  cycleNumber: number;
  startsAt: Date;
  endsAt: Date;
  grantedPhotos: number;
  rolloverReceived: number;
  usedPhotos: number;
  refundedPhotos: number;
  expiredPhotos: number;
  remainingPhotos: number;
  isClosed: boolean;
}

export interface LedgerMovement {
  type: LedgerType;
  quantity: number;
  description: string;
  balanceAfter: number;
  cycleNumber: number;
  occurredAt: Date;
}

export interface OrderInput {
  orderNumber: string;
  photoCount: number;
  status: OrderStatus;
  notes?: string;
}

export function calculateContractEndDate(startsAt: Date, durationInMonths: number) {
  return subDays(addMonths(startsAt, durationInMonths), 1);
}

export function buildCycleWindow(startsAt: Date, cycleNumber: number) {
  const cycleStart = addMonths(startsAt, cycleNumber - 1);
  const nextCycleStart = addMonths(startsAt, cycleNumber);

  return {
    cycleNumber,
    startsAt: cycleStart,
    endsAt: subDays(nextCycleStart, 1)
  };
}

export function buildContractCycles(plan: PlanRuleSet, startsAt: Date): CycleSnapshot[] {
  return Array.from({ length: plan.durationInMonths }, (_, index) => {
    const window = buildCycleWindow(startsAt, index + 1);

    return {
      ...window,
      grantedPhotos: plan.releaseAllCreditsUpfront
        ? index === 0
          ? plan.monthlyPhotoAllowance * plan.durationInMonths
          : 0
        : plan.monthlyPhotoAllowance,
      rolloverReceived: 0,
      usedPhotos: 0,
      refundedPhotos: 0,
      expiredPhotos: 0,
      remainingPhotos: plan.releaseAllCreditsUpfront
        ? index === 0
          ? plan.monthlyPhotoAllowance * plan.durationInMonths
          : 0
        : plan.monthlyPhotoAllowance,
      isClosed: false
    };
  });
}

export function getCurrentCycleNumber(startsAt: Date, totalCycles: number, now: Date) {
  if (isAfter(startsAt, now)) {
    return 0;
  }

  const cycleNumber = differenceInCalendarMonths(now, startsAt) + 1;
  return Math.min(Math.max(cycleNumber, 1), totalCycles);
}

export function processCycleTurnover(params: {
  plan: PlanRuleSet;
  previousCycle: CycleSnapshot | null;
  nextCycle: CycleSnapshot;
  processedAt: Date;
}) {
  const { plan, previousCycle, nextCycle, processedAt } = params;

  if (previousCycle && previousCycle.isClosed) {
    throw new Error("O ciclo anterior ja foi encerrado. Bloqueio contra liberacao duplicada.");
  }

  const previousBalance = previousCycle ? previousCycle.remainingPhotos : 0;
  const rolloverReceived = previousCycle && plan.allowRollover ? previousBalance : 0;
  const expiredPhotos = previousCycle && !plan.allowRollover ? previousBalance : 0;

  const updatedPreviousCycle = previousCycle
    ? {
        ...previousCycle,
        remainingPhotos: plan.allowRollover ? 0 : 0,
        expiredPhotos,
        isClosed: true
      }
    : null;

  const updatedNextCycle = {
    ...nextCycle,
    rolloverReceived,
    remainingPhotos: nextCycle.grantedPhotos + rolloverReceived
  };

  const movements: LedgerMovement[] = [];

  if (previousCycle && expiredPhotos > 0) {
    movements.push({
      type: "fotos-expiradas",
      quantity: expiredPhotos,
      description: `Expiracao do saldo remanescente do ciclo ${previousCycle.cycleNumber}.`,
      balanceAfter: 0,
      cycleNumber: previousCycle.cycleNumber,
      occurredAt: processedAt
    });
  }

  movements.push({
    type: "franquia-mensal-liberada",
    quantity: nextCycle.grantedPhotos,
    description: `Liberacao da franquia do ciclo ${nextCycle.cycleNumber}.`,
    balanceAfter: updatedNextCycle.remainingPhotos,
    cycleNumber: nextCycle.cycleNumber,
    occurredAt: processedAt
  });

  if (rolloverReceived > 0) {
    movements.push({
      type: "renovacao",
      quantity: rolloverReceived,
      description: `Saldo acumulado transportado para o ciclo ${nextCycle.cycleNumber}.`,
      balanceAfter: updatedNextCycle.remainingPhotos,
      cycleNumber: nextCycle.cycleNumber,
      occurredAt: processedAt
    });
  }

  return {
    previousCycle: updatedPreviousCycle,
    nextCycle: updatedNextCycle,
    movements
  };
}

export function createOrder(params: {
  subscription: SubscriptionSnapshot;
  cycle: CycleSnapshot;
  order: OrderInput;
  createdAt: Date;
}) {
  const { subscription, cycle, order, createdAt } = params;

  if (subscription.status !== "ativa") {
    throw new Error("Somente assinaturas ativas podem criar pedidos.");
  }

  if (cycle.isClosed) {
    throw new Error("Nao e permitido criar pedido em ciclo encerrado.");
  }

  if (order.photoCount <= 0) {
    throw new Error("A quantidade de fotos do pedido deve ser maior que zero.");
  }

  if (order.photoCount > cycle.remainingPhotos) {
    throw new Error("O pedido ultrapassa o saldo disponivel do ciclo atual.");
  }

  const updatedCycle = {
    ...cycle,
    usedPhotos: cycle.usedPhotos + order.photoCount,
    remainingPhotos: cycle.remainingPhotos - order.photoCount
  };

  const updatedSubscription = {
    ...subscription,
    currentAvailablePhotos: updatedCycle.remainingPhotos,
    currentUsedPhotos: updatedCycle.usedPhotos
  };

  const movement: LedgerMovement = {
    type: "fotos-utilizadas",
    quantity: order.photoCount,
    description: `Pedido ${order.orderNumber} criado com ${order.photoCount} fotos.`,
    balanceAfter: updatedCycle.remainingPhotos,
    cycleNumber: cycle.cycleNumber,
    occurredAt: createdAt
  };

  return {
    subscription: updatedSubscription,
    cycle: updatedCycle,
    movement
  };
}

export function cancelOrder(params: {
  cycle: CycleSnapshot;
  orderPhotoCount: number;
  orderStatusBeforeCancel: OrderStatus;
  cycleAlreadyClosed: boolean;
  canceledAt: Date;
}) {
  const { cycle, orderPhotoCount, orderStatusBeforeCancel, cycleAlreadyClosed, canceledAt } = params;
  const productionLockedStatuses: OrderStatus[] = ["em-producao", "pronto", "entregue"];

  if (productionLockedStatuses.includes(orderStatusBeforeCancel)) {
    return {
      shouldRefund: false,
      cycle,
      movement: null
    };
  }

  if (cycleAlreadyClosed) {
    return {
      shouldRefund: false,
      cycle,
      movement: null
    };
  }

  const updatedCycle = {
    ...cycle,
    refundedPhotos: cycle.refundedPhotos + orderPhotoCount,
    usedPhotos: Math.max(cycle.usedPhotos - orderPhotoCount, 0),
    remainingPhotos: cycle.remainingPhotos + orderPhotoCount
  };

  return {
    shouldRefund: true,
    cycle: updatedCycle,
    movement: {
      type: "estorno" as const,
      quantity: orderPhotoCount,
      description: "Pedido cancelado antes da producao. Saldo devolvido ao ciclo original.",
      balanceAfter: updatedCycle.remainingPhotos,
      cycleNumber: cycle.cycleNumber,
      occurredAt: canceledAt
    }
  };
}

export function buildWhatsappOrderMessage(clientName: string, orderNumber: string, photoCount: number) {
  return `Ola, sou ${clientName}. Acabei de criar o pedido #${orderNumber} com ${photoCount} fotos. Quero enviar minhas fotos para revelacao.`;
}

export function getMonthsRemaining(currentCycleNumber: number, totalCycles: number) {
  return Math.max(totalCycles - currentCycleNumber, 0);
}

export function getNextCycleStartDate(cycleEndDate: Date) {
  return addDays(cycleEndDate, 1);
}
