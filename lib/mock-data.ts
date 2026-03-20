import {
  buildContractCycles,
  buildWhatsappOrderMessage,
  calculateContractEndDate,
  createOrder,
  getMonthsRemaining,
  processCycleTurnover,
  type PlanRuleSet,
  type SubscriptionSnapshot
} from "@/lib/domain/subscription-rules";
import { formatCurrency } from "@/lib/utils";

const plan: PlanRuleSet = {
  planId: "plan-50-6",
  commercialName: "Clube Essencial 50",
  monthlyPhotoAllowance: 50,
  durationInMonths: 6,
  allowRollover: false,
  releaseAllCreditsUpfront: false
};

const startsAt = new Date("2026-04-10T00:00:00-03:00");
const endsAt = calculateContractEndDate(startsAt, plan.durationInMonths);
const cycles = buildContractCycles(plan, startsAt);

const cycleOne = {
  ...cycles[0],
  usedPhotos: 19,
  remainingPhotos: 31
};

const cycleTwoBase = cycles[1];

const rolloverResult = processCycleTurnover({
  plan,
  previousCycle: cycleOne,
  nextCycle: cycleTwoBase,
  processedAt: new Date("2026-05-10T08:00:00-03:00")
});

const subscription: SubscriptionSnapshot = {
  subscriptionId: "sub-001",
  startsAt,
  endsAt,
  status: "ativa",
  totalCycles: 6,
  currentCycleNumber: 2,
  currentAvailablePhotos: rolloverResult.nextCycle.remainingPhotos,
  currentUsedPhotos: rolloverResult.nextCycle.usedPhotos
};

const orderCreation = createOrder({
  subscription,
  cycle: {
    ...rolloverResult.nextCycle
  },
  order: {
    orderNumber: "100245",
    photoCount: 19,
    status: "aguardando-envio"
  },
  createdAt: new Date("2026-05-12T10:30:00-03:00")
});

export const marketingPlans = [
  {
    id: "30-1",
    name: "Plano 30 Fotos",
    monthlyPhotos: 30,
    months: 1,
    totalPriceInCents: 8900,
    monthlyPriceInCents: 8900,
    rollover: false
  },
  {
    id: "30-3",
    name: "Plano 30 Fotos",
    monthlyPhotos: 30,
    months: 3,
    totalPriceInCents: 24900,
    monthlyPriceInCents: 8300,
    rollover: false
  },
  {
    id: "50-6",
    name: "Clube Essencial 50",
    monthlyPhotos: 50,
    months: 6,
    totalPriceInCents: 47400,
    monthlyPriceInCents: 7900,
    rollover: false
  },
  {
    id: "100-6",
    name: "Clube Pro 100",
    monthlyPhotos: 100,
    months: 6,
    totalPriceInCents: 77400,
    monthlyPriceInCents: 12900,
    rollover: true
  }
].map((item) => ({
  ...item,
  totalPrice: formatCurrency(item.totalPriceInCents),
  monthlyPrice: formatCurrency(item.monthlyPriceInCents)
}));

export const clientDashboard = {
  clientName: "Mariana Souza",
  planName: plan.commercialName,
  monthlyPhotos: plan.monthlyPhotoAllowance,
  durationInMonths: plan.durationInMonths,
  cycleLabel: `${subscription.currentCycleNumber} de ${subscription.totalCycles}`,
  currentCycleStart: rolloverResult.nextCycle.startsAt,
  currentCycleEnd: rolloverResult.nextCycle.endsAt,
  availablePhotos: orderCreation.subscription.currentAvailablePhotos,
  usedPhotos: orderCreation.subscription.currentUsedPhotos,
  expiredPhotos: rolloverResult.previousCycle?.expiredPhotos ?? 0,
  monthsRemaining: getMonthsRemaining(subscription.currentCycleNumber, subscription.totalCycles),
  whatsappMessage: buildWhatsappOrderMessage("Mariana Souza", "100245", 19),
  orders: [
    {
      orderNumber: "100245",
      createdAt: new Date("2026-05-12T10:30:00-03:00"),
      photoCount: 19,
      cycleLabel: "Ciclo 2",
      deductedPhotos: 19,
      status: "Aguardando envio das fotos",
      notes: "Cliente enviara pelo WhatsApp."
    },
    {
      orderNumber: "100112",
      createdAt: new Date("2026-04-14T09:00:00-03:00"),
      photoCount: 12,
      cycleLabel: "Ciclo 1",
      deductedPhotos: 12,
      status: "Entregue",
      notes: "Entrega concluida em loja."
    }
  ],
  ledger: [
    ...rolloverResult.movements,
    orderCreation.movement
  ]
};

export const adminDashboard = {
  activeSubscribers: 128,
  plansByRange: [
    { label: "30 fotos/mês", total: 48 },
    { label: "50 fotos/mês", total: 55 },
    { label: "100 fotos/mês", total: 25 }
  ],
  releasedPhotosInMonth: 5840,
  usedPhotosInMonth: 4321,
  expiredPhotosInMonth: 217,
  pendingOrders: 18,
  subscriptionsNearEnd: [
    {
      clientName: "Mariana Souza",
      planName: "Clube Essencial 50",
      endsAt: new Date("2026-10-09T23:59:59-03:00"),
      monthsRemaining: 4
    },
    {
      clientName: "Felipe Ramos",
      planName: "Plano 30 Fotos",
      endsAt: new Date("2026-03-31T23:59:59-03:00"),
      monthsRemaining: 0
    }
  ],
  activeSubscriptions: [
    {
      clientName: "Mariana Souza",
      planName: "Clube Essencial 50",
      currentCycle: "2 de 6",
      availablePhotos: 31,
      status: "Ativa"
    },
    {
      clientName: "Pedro Lima",
      planName: "Plano 30 Fotos",
      currentCycle: "1 de 3",
      availablePhotos: 24,
      status: "Ativa"
    }
  ]
};
