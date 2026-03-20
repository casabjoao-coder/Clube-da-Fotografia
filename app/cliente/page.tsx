import Link from "next/link";
import { redirect } from "next/navigation";
import { cancelOrderAction, createOrderAction } from "@/app/actions/order";
import { subscribeToPlanAction } from "@/app/actions/subscription";
import { MetricCard } from "@/components/ui/metric-card";
import { SectionTitle } from "@/components/ui/section-title";
import {
  buildWhatsappOrderMessage,
  getMonthsRemaining
} from "@/lib/domain/subscription-rules";
import { getCurrentSession } from "@/lib/auth/session";
import { getPlanCatalog } from "@/lib/data/plans";
import { listClientSubscriptions } from "@/lib/data/subscriptions";
import {
  formatLedgerType,
  formatOrderStatus,
  formatSubscriptionStatus
} from "@/lib/presenters/dashboard";
import { formatDate, formatDateRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ClientePage() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/entrar");
  }

  if (session.user.role !== "CLIENTE") {
    redirect("/admin");
  }

  const [subscriptions, plans] = await Promise.all([
    listClientSubscriptions(session.user.id),
    getPlanCatalog().catch(() => [])
  ]);
  const subscription = subscriptions[0];

  if (!subscription) {
    return (
      <div className="stack-xl">
        <section className="dashboard-hero">
          <div>
            <span className="badge">Area do cliente</span>
            <h1>Ola, {session.user.fullName}</h1>
            <p>
              Sua conta ja esta pronta. O proximo passo e vincular um plano para
              liberar o painel completo de ciclos, saldo e pedidos.
            </p>
          </div>

          <div className="actions">
            <Link href="/" className="button button-primary">
              Ver planos disponiveis
            </Link>
          </div>
        </section>

        <section className="summary-grid">
          <article className="card">
            <h3>Nenhuma assinatura ativa ainda</h3>
            <p>
              Assim que um plano for contratado, esta area vai mostrar ciclo
              atual, saldo mensal, historico de pedidos e extrato.
            </p>
          </article>
          <article className="card">
            <h3>O que falta ligar</h3>
            <p>
              A estrutura de autenticacao ja esta pronta. O proximo passo do
              sistema e conectar a contratacao real de plano.
            </p>
          </article>
          <article className="card">
            <h3>Contratacao rapida</h3>
            {plans.length === 0 ? (
              <p>Assim que os planos forem cadastrados no admin, eles aparecerao aqui.</p>
            ) : (
              <div className="inline-plan-list">
                {plans.slice(0, 3).map((plan) => (
                  <form key={plan.id} action={subscribeToPlanAction} className="inline-plan-card">
                    <input type="hidden" name="planId" value={plan.id} />
                    <strong>{plan.commercialName}</strong>
                    <span>
                      {plan.monthlyPhotoAllowance} fotos por mes durante {plan.durationInMonths}{" "}
                      {plan.durationInMonths === 1 ? "mes" : "meses"}
                    </span>
                    <button type="submit" className="button button-primary">
                      Contratar
                    </button>
                  </form>
                ))}
              </div>
            )}
          </article>
        </section>
      </div>
    );
  }

  const currentCycle =
    subscription.cycles.find((cycle) => cycle.cycleNumber === subscription.currentCycleNumber) ??
    subscription.cycles[0];
  const lastOrder = subscription.orders[0];
  const whatsappMessage = buildWhatsappOrderMessage(
    session.user.fullName,
    lastOrder?.orderNumber ?? "novo-pedido",
    lastOrder?.photoCount ?? 0
  );
  const whatsappUrl = `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "5585000000000"}?text=${encodeURIComponent(whatsappMessage)}`;
  const monthsRemaining = getMonthsRemaining(
    subscription.currentCycleNumber,
    subscription.totalCycles
  );
  const expiredPhotos = subscription.cycles.reduce(
    (total, cycle) => total + cycle.expiredPhotos,
    0
  );
  const extraCreditsInCurrentCycle = subscription.ledgerEntries
    .filter(
      (entry) =>
        entry.referenceType === "EXTRA_CREDITS" &&
        entry.cycle?.cycleNumber === subscription.currentCycleNumber
    )
    .reduce((total, entry) => total + entry.quantity, 0);
  const buyMorePhotosMessage = encodeURIComponent(
    `Olá, sou ${session.user.fullName}. Meu saldo do ciclo atual está baixo e quero comprar mais fotos para este mês.`
  );
  const buyMorePhotosUrl = `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "5585000000000"}?text=${buyMorePhotosMessage}`;

  return (
    <div className="stack-xl">
      <section className="dashboard-hero">
        <div>
          <span className="badge">Area do cliente</span>
          <h1>Ola, {session.user.fullName}</h1>
          <p>
            Seu plano: {subscription.plan.monthlyAllowance.photoLimit} fotos por
            mes. Duracao: {subscription.plan.duration.months} meses.
          </p>
        </div>

        <div className="actions">
          <Link href="/" className="button button-secondary">
            Renovar plano
          </Link>
          <a href={whatsappUrl} className="button button-primary" target="_blank">
            Falar no WhatsApp
          </a>
        </div>
      </section>

      <section className="metrics-grid">
        <MetricCard
          label="Ciclo atual"
          value={`${subscription.currentCycleNumber} de ${subscription.totalCycles}`}
          detail={
            currentCycle
              ? formatDateRange(currentCycle.startsAt, currentCycle.endsAt)
              : "Ciclo atual ainda nao encontrado"
          }
        />
        <MetricCard
          label="Fotos disponiveis neste mes"
          value={subscription.currentAvailablePhotos}
          detail={`Fotos usadas neste mes: ${subscription.currentUsedPhotos}`}
        />
        <MetricCard
          label="Meses restantes"
          value={monthsRemaining}
          detail={`Fotos expiradas em meses anteriores: ${expiredPhotos}`}
        />
        <MetricCard
          label="Créditos extras neste ciclo"
          value={extraCreditsInCurrentCycle}
          detail="Válidos somente até o fim do ciclo atual."
        />
      </section>

      <section className="stack-lg">
        <SectionTitle
          title="Resumo do contrato"
          description="O sistema trabalha com franquia mensal. A cada novo ciclo, a nova quantidade entra automaticamente enquanto a assinatura estiver ativa."
        />

        <div className="summary-grid">
          <article className="card">
            <h3>Plano contratado</h3>
            <p>{subscription.plan.commercialName}</p>
            <p>{subscription.plan.monthlyAllowance.photoLimit} fotos por mes</p>
            <p>Duracao total: {subscription.plan.duration.months} meses</p>
            <p>Status: {formatSubscriptionStatus(subscription.status)}</p>
          </article>
          <article className="card">
            <h3>Proximo passo</h3>
            <p>Pedido novo usa apenas o saldo disponivel do ciclo atual.</p>
            <p>
              Se o pedido for cancelado antes da producao, o saldo volta para
              este mesmo ciclo.
            </p>
            <a href={buyMorePhotosUrl} className="button button-secondary inline-button" target="_blank">
              Comprar mais fotos
            </a>
          </article>
        </div>
      </section>

      <section className="stack-lg">
        <SectionTitle
          title="Novo pedido de revelacao"
          description="O pedido sempre usa o saldo do ciclo atual. O sistema impede quantidade acima do disponivel."
        />

        <article className="card">
          <form action={createOrderAction} className="auth-form">
            <input type="hidden" name="subscriptionId" value={subscription.id} />

            <div className="feature-grid">
              <label className="field">
                <span>Quantidade de fotos</span>
                <input
                  name="photoCount"
                  type="number"
                  min="1"
                  max={subscription.currentAvailablePhotos}
                  placeholder="10"
                  required
                />
              </label>

              <label className="field">
                <span>Saldo disponivel neste ciclo</span>
                <input
                  value={`${subscription.currentAvailablePhotos} fotos`}
                  readOnly
                  disabled
                />
              </label>
            </div>

            <label className="field">
              <span>Observacoes</span>
              <input
                name="notes"
                type="text"
                placeholder="Ex.: fotos de aniversario para revelacao fosca"
              />
            </label>

            <button type="submit" className="button button-primary">
              Criar pedido
            </button>

            {subscription.currentAvailablePhotos === 0 ? (
              <div className="warning-box">
                <strong>Suas fotos deste ciclo acabaram.</strong>
                <p>
                  Você pode aguardar o próximo ciclo mensal ou comprar mais fotos válidas
                  somente até o fim deste ciclo.
                </p>
                <a href={buyMorePhotosUrl} className="button button-secondary inline-button" target="_blank">
                  Comprar mais fotos
                </a>
              </div>
            ) : null}
          </form>
        </article>
      </section>

      <section className="stack-lg">
        <SectionTitle
          title="Historico de pedidos"
          description="Cada pedido fica ligado ao ciclo mensal em que foi abatido."
        />

        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Data</th>
                <th>Fotos</th>
                <th>Ciclo</th>
                <th>Status</th>
                <th>Observacoes</th>
              </tr>
            </thead>
            <tbody>
              {subscription.orders.length === 0 ? (
                <tr>
                  <td colSpan={6}>Nenhum pedido registrado ainda.</td>
                </tr>
              ) : (
                subscription.orders.map((order) => (
                  <tr key={order.id}>
                    <td>#{order.orderNumber}</td>
                    <td>{formatDate(order.orderDate)}</td>
                    <td>{order.photoCount}</td>
                    <td>Ciclo {order.cycle.cycleNumber}</td>
                    <td>{formatOrderStatus(order.status)}</td>
                    <td>
                      <div className="table-actions">
                        <span>{order.notes ?? "-"}</span>
                        {["AGUARDANDO_ENVIO", "AGUARDANDO_CONFIRMACAO"].includes(
                          order.status
                        ) ? (
                          <form action={cancelOrderAction}>
                            <input type="hidden" name="orderId" value={order.id} />
                            <button type="submit" className="button button-secondary button-small">
                              Cancelar
                            </button>
                          </form>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="stack-lg">
        <SectionTitle
          title="Extrato de movimentacoes"
          description="Auditoria do saldo da assinatura com data, tipo, quantidade e descricao."
        />

        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Tipo</th>
                <th>Quantidade</th>
                <th>Ciclo</th>
                <th>Saldo apos</th>
                <th>Descricao</th>
              </tr>
            </thead>
            <tbody>
              {subscription.ledgerEntries.length === 0 ? (
                <tr>
                  <td colSpan={6}>Nenhuma movimentacao registrada ainda.</td>
                </tr>
              ) : (
                subscription.ledgerEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatDate(entry.occurredAt)}</td>
                    <td>{formatLedgerType(entry.type, entry.referenceType)}</td>
                    <td>{entry.quantity}</td>
                    <td>{entry.cycle ? entry.cycle.cycleNumber : "-"}</td>
                    <td>{entry.balanceAfter}</td>
                    <td>{entry.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
