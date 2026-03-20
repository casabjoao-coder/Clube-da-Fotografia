import {
  createMonthlyAllowanceAction,
  createPlanAction,
  createPlanDurationAction
} from "@/app/actions/admin";
import { redirect } from "next/navigation";
import { AdminFormCard } from "@/components/admin/admin-form-card";
import { MetricCard } from "@/components/ui/metric-card";
import { SectionTitle } from "@/components/ui/section-title";
import { getCurrentSession } from "@/lib/auth/session";
import {
  getAdminConfigurationData,
  getAdminDashboardData
} from "@/lib/data/admin";
import { formatSubscriptionStatus } from "@/lib/presenters/dashboard";
import { formatCurrency, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/entrar");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/cliente");
  }

  const [config, dashboard] = await Promise.all([
    getAdminConfigurationData().catch(() => ({
      allowances: [],
      durations: [],
      plans: []
    })),
    getAdminDashboardData().catch(() => ({
      activeSubscribers: 0,
      pendingOrders: 0,
      releasedPhotosInMonth: 0,
      usedPhotosInMonth: 0,
      expiredPhotosInMonth: 0,
      plansByRange: [],
      subscriptionsNearEnd: [],
      activeSubscriptions: []
    }))
  ]);

  return (
    <div className="stack-xl">
      <section className="dashboard-hero">
        <div>
          <span className="badge">Painel administrativo</span>
          <h1>Operação comercial e controle de saldo</h1>
          <p>
            Visão resumida das assinaturas ativas, pedidos pendentes, expiração mensal
            e clientes próximos do fim do contrato.
          </p>
        </div>
      </section>

      <section className="metrics-grid">
        <MetricCard label="Assinantes ativos" value={dashboard.activeSubscribers} />
        <MetricCard label="Fotos liberadas no mes" value={dashboard.releasedPhotosInMonth} />
        <MetricCard label="Fotos usadas no mes" value={dashboard.usedPhotosInMonth} />
        <MetricCard label="Fotos expiradas no mes" value={dashboard.expiredPhotosInMonth} />
        <MetricCard label="Pedidos pendentes" value={dashboard.pendingOrders} />
      </section>

      <section className="stack-lg">
        <SectionTitle
          title="Faixas de planos"
          description="As franquias mensais e durações ficam separadas para permitir combinações comerciais consistentes."
        />

        <div className="pricing-grid">
          {config.plans.length === 0 ? (
            <article className="card">
              <h3>Nenhum plano comercial cadastrado</h3>
              <p>Cadastre franquias, duracoes e planos para ativar a vitrine e a contratacao.</p>
            </article>
          ) : (
            config.plans.map((plan) => (
              <article className="card" key={plan.id}>
                <h3>{plan.commercialName}</h3>
                <p>{plan.monthlyAllowance.photoLimit} fotos por mes</p>
                <p>
                  Duracao: {plan.duration.months}{" "}
                  {plan.duration.months === 1 ? "mes" : "meses"}
                </p>
                <p>Valor total: {formatCurrency(plan.totalPriceInCents)}</p>
                <p>
                  Valor mensal equivalente:{" "}
                  {formatCurrency(plan.equivalentMonthlyPriceInCents)}
                </p>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="summary-grid">
        <article className="card">
          <SectionTitle title="Planos por faixa" />
          <ul className="plain-list">
            {dashboard.plansByRange.length === 0 ? (
              <li>Nenhuma assinatura ativa ainda.</li>
            ) : (
              dashboard.plansByRange.map((item) => (
              <li key={item.label}>
                {item.label}: {item.total} assinaturas
              </li>
              ))
            )}
          </ul>
        </article>

        <article className="card">
          <SectionTitle title="Assinaturas próximas do fim" />
          <ul className="plain-list">
            {dashboard.subscriptionsNearEnd.length === 0 ? (
              <li>Nenhuma assinatura proxima do fim no momento.</li>
            ) : (
              dashboard.subscriptionsNearEnd.map((item) => (
              <li key={item.clientName}>
                {item.clientName} - {item.planName} - termina em {formatDate(item.endsAt)}
              </li>
              ))
            )}
          </ul>
        </article>
      </section>

      <section className="stack-lg">
        <SectionTitle
          title="Assinaturas ativas"
          description="Base para futuras ações administrativas: pausar, cancelar, ajustar saldo, aplicar bônus e renovar."
        />

        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Plano</th>
                <th>Ciclo atual</th>
                <th>Fotos disponíveis</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {dashboard.activeSubscriptions.length === 0 ? (
                <tr>
                  <td colSpan={5}>Nenhuma assinatura encontrada ainda.</td>
                </tr>
              ) : (
                dashboard.activeSubscriptions.map((item) => (
                  <tr key={item.id}>
                    <td>{item.clientName}</td>
                    <td>{item.planName}</td>
                    <td>{item.currentCycle}</td>
                    <td>{item.availablePhotos}</td>
                    <td>{formatSubscriptionStatus(item.status)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="stack-lg">
        <SectionTitle
          title="Cadastro comercial"
          description="Estrutura para o administrador criar franquias, durações e combinações de planos sem mexer no código."
        />

        <div className="feature-grid">
          <AdminFormCard
            title="Nova franquia mensal"
            description="Exemplo: 30 fotos por mês, 50 fotos por mês, 100 fotos por mês."
            submitLabel="Salvar franquia"
            action={createMonthlyAllowanceAction}
          >
            <label className="field">
              <span>Nome</span>
              <input name="name" type="text" placeholder="30 fotos por mês" required />
            </label>
            <label className="field">
              <span>Quantidade de fotos</span>
              <input name="photoLimit" type="number" min="1" placeholder="30" required />
            </label>
          </AdminFormCard>

          <AdminFormCard
            title="Nova duração"
            description="Exemplo: 1 mês, 3 meses, 6 meses."
            submitLabel="Salvar duração"
            action={createPlanDurationAction}
          >
            <label className="field">
              <span>Nome</span>
              <input name="name" type="text" placeholder="3 meses" required />
            </label>
            <label className="field">
              <span>Quantidade de meses</span>
              <input name="months" type="number" min="1" placeholder="3" required />
            </label>
          </AdminFormCard>
        </div>

        <AdminFormCard
          title="Novo plano comercial"
          description="Cada plano combina uma franquia mensal, uma duração, preços e regras de expiração."
          submitLabel="Salvar plano"
          action={createPlanAction}
        >
          <div className="feature-grid">
            <label className="field">
              <span>Nome comercial</span>
              <input name="commercialName" type="text" placeholder="Clube Essencial 50" required />
            </label>

            <label className="field">
              <span>Franquia mensal</span>
              <select name="monthlyAllowanceId" defaultValue="" required>
                <option value="" disabled>
                  Selecione
                </option>
                {config.allowances.map((allowance) => (
                  <option key={allowance.id} value={allowance.id}>
                    {allowance.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Duração</span>
              <select name="durationId" defaultValue="" required>
                <option value="" disabled>
                  Selecione
                </option>
                {config.durations.map((duration) => (
                  <option key={duration.id} value={duration.id}>
                    {duration.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Valor total em centavos</span>
              <input name="totalPriceInCents" type="number" min="0" placeholder="47400" required />
            </label>

            <label className="field">
              <span>Valor mensal equivalente em centavos</span>
              <input
                name="equivalentMonthlyPriceInCents"
                type="number"
                min="0"
                placeholder="7900"
                required
              />
            </label>

            <label className="field">
              <span>Status</span>
              <select name="status" defaultValue="ATIVO">
                <option value="ATIVO">Ativo</option>
                <option value="INATIVO">Inativo</option>
              </select>
            </label>
          </div>

          <label className="field">
            <span>Regra de expiração</span>
            <input
              name="expirationPolicy"
              type="text"
              placeholder="Saldo expira ao final de cada ciclo mensal."
              required
            />
          </label>

          <div className="checkbox-row">
            <label className="checkbox-field">
              <input name="allowRollover" type="checkbox" />
              <span>Permitir acúmulo de saldo para o mês seguinte</span>
            </label>

            <label className="checkbox-field">
              <input name="releaseAllCreditsUpfront" type="checkbox" />
              <span>Liberar todo o saldo do contrato de uma vez</span>
            </label>
          </div>
        </AdminFormCard>

        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Plano</th>
                <th>Franquia</th>
                <th>Duração</th>
                <th>Acúmulo</th>
                <th>Liberação total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {config.plans.length === 0 ? (
                <tr>
                  <td colSpan={6}>Nenhum plano cadastrado ainda.</td>
                </tr>
              ) : (
                config.plans.map((plan) => (
                  <tr key={plan.id}>
                    <td>{plan.commercialName}</td>
                    <td>{plan.monthlyAllowance.name}</td>
                    <td>{plan.duration.name}</td>
                    <td>{plan.allowRollover ? "Sim" : "Não"}</td>
                    <td>{plan.releaseAllCreditsUpfront ? "Sim" : "Não"}</td>
                    <td>{plan.status === "ATIVO" ? "Ativo" : "Inativo"}</td>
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
