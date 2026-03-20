import Link from "next/link";
import { subscribeToPlanAction } from "@/app/actions/subscription";
import { getCurrentSession } from "@/lib/auth/session";
import { listPlans } from "@/lib/data/plans";
import { MetricCard } from "@/components/ui/metric-card";
import { SectionTitle } from "@/components/ui/section-title";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

const commercialBoard = [
  {
    title: "Faixas comerciais",
    items: [
      "30 fotos por mês",
      "50 fotos por mês",
      "100 fotos por mês",
      "Espaço para faixas extras"
    ]
  },
  {
    title: "Prazos de contratação",
    items: [
      "1 mês",
      "3 meses",
      "6 meses",
      "Espaço para campanhas sazonais"
    ]
  },
  {
    title: "Condições e diferenciais",
    items: [
      "Inserir observações comerciais",
      "Inserir política de saldo",
      "Inserir bônus ou brinde",
      "Inserir regra de renovação"
    ]
  }
];

export default async function HomePage() {
  const [plans, session] = await Promise.all([
    listPlans().catch(() => []),
    getCurrentSession().catch(() => null)
  ]);
  const totalMonthlyPhotos = plans.reduce(
    (total, plan) => total + plan.monthlyAllowance.photoLimit,
    0
  );
  const databaseUnavailable = plans.length === 0;

  return (
    <div className="stack-xl">
      <section className="hero">
        <div className="hero-copy">
          <span className="badge">Clube da Fotografia</span>
          <h1>Planos mensais de revelação com clareza, controle e cara de produto profissional</h1>
          <p>
            Uma plataforma de assinatura pensada para a Fotografe Mais vender
            com mais segurança, apresentar melhor os planos e acompanhar cada
            cliente com saldo mensal, ciclos e pedidos organizados.
          </p>
          <div className="actions">
            <Link
              href={session?.user.role === "ADMIN" ? "/admin" : session ? "/cliente" : "/cadastro"}
              className="button button-primary"
            >
              {session ? "Abrir meu painel" : "Começar agora"}
            </Link>
            <Link href="/cliente" className="button button-secondary">
              Ver área do cliente
            </Link>
          </div>

          <div className="hero-stat-bar">
            <article className="hero-stat">
              <strong>{plans.length}</strong>
              <span>planos ativos no catálogo</span>
            </article>
            <article className="hero-stat">
              <strong>{totalMonthlyPhotos}</strong>
              <span>fotos por mês somadas nas faixas</span>
            </article>
            <article className="hero-stat">
              <strong>100%</strong>
              <span>foco em processo claro e comercial</span>
            </article>
          </div>
        </div>

        <aside className="hero-panel hero-panel-brand">
          <span className="hero-panel-topline">Apresentação comercial</span>
          <h3>O cliente entende rápido o plano, o ciclo do mês e quantas fotos ainda pode usar.</h3>
          <p>
            A experiência foi pensada para reduzir dúvida na contratação e
            facilitar a operação depois, sem linguagem técnica desnecessária.
          </p>
          <div className="hero-feature-list">
            <article>
              <strong>Mais clareza na venda</strong>
              <span>O cliente escolhe fotos por mês e duração sem confusão de pacote total.</span>
            </article>
            <article>
              <strong>Mais controle na operação</strong>
              <span>Saldo mensal, ciclo atual, expiração e pedidos ficam visíveis de forma objetiva.</span>
            </article>
            <article>
              <strong>Mais confiança na marca</strong>
              <span>Layout leve, responsivo e com apresentação compatível com uso comercial.</span>
            </article>
          </div>
        </aside>
      </section>

      <section className="metrics-grid">
        <MetricCard
          label="Catálogo dinâmico"
          value={`${plans.length} planos publicados`}
          detail="A vitrine já lê os planos ativos do banco para exibir as opções da assinatura."
        />
        <MetricCard
          label="Fluxo comercial"
          value="Contratação conectada"
          detail="Os cards já podem iniciar a assinatura e levar o cliente para a área autenticada."
        />
        <MetricCard
          label="Experiência"
          value="Painel mais claro"
          detail="Cliente e administrador enxergam melhor o que foi contratado e o que ainda está disponível."
        />
      </section>

      <section className="baseboard">
        <article className="baseboard-card">
          <span className="eyebrow">Como funciona</span>
          <h2>Fotos por mês, por um período definido</h2>
          <p>
            O cliente escolhe a franquia mensal e por quantos meses quer contratar.
            A cada novo ciclo, a quantidade do mês entra novamente conforme a regra do plano.
          </p>
        </article>

        <article className="baseboard-card">
          <span className="eyebrow">O que o cliente vê</span>
          <ul className="plain-list">
            <li>Plano contratado</li>
            <li>Fotos disponíveis neste mês</li>
            <li>Ciclo atual e meses restantes</li>
            <li>Histórico de pedidos e movimentações</li>
          </ul>
        </article>

        <article className="baseboard-card">
          <span className="eyebrow">O que a operação controla</span>
          <ul className="plain-list">
            <li>Liberação mensal da franquia</li>
            <li>Expiração ou acúmulo de saldo</li>
            <li>Pedidos, cancelamentos e estornos</li>
            <li>Extrato detalhado por assinatura</li>
          </ul>
        </article>
      </section>

      <section className="stack-lg">
        <SectionTitle
          title="Planos disponíveis agora"
          description="Esses cards já leem os planos ativos do banco e permitem iniciar a contratação real."
        />

        {databaseUnavailable ? (
          <article className="card status-card">
            <span className="eyebrow">Modo visual</span>
            <h3>O front está carregando, mas o banco não está conectado</h3>
            <p>
              A interface continua visível para revisão visual. Para listar os
              planos reais e contratar, o banco configurado em
              <strong> DATABASE_URL</strong> precisa estar acessível.
            </p>
          </article>
        ) : null}

        <div className="pricing-grid">
          {plans.length === 0 ? (
            <article className="card pricing-card">
              <span className="eyebrow">Catálogo vazio</span>
              <h3>Nenhum plano ativo ainda</h3>
              <p>Cadastre franquias, durações e planos no painel administrativo.</p>
              <Link href="/admin" className="button button-primary">
                Ir para o admin
              </Link>
            </article>
          ) : (
            plans.map((plan) => (
              <article key={plan.id} className="card pricing-card">
                <span className="eyebrow">{plan.commercialName}</span>
                <h3>{plan.monthlyAllowance.photoLimit} fotos por mês</h3>
                <div className="pricing-pills">
                  <span className="pricing-pill">
                    {plan.duration.months} {plan.duration.months === 1 ? "mês" : "meses"}
                  </span>
                  <span className="pricing-pill">
                    {plan.allowRollover ? "Com acúmulo" : "Sem acúmulo"}
                  </span>
                </div>
                <p>
                  Duração: {plan.duration.months}{" "}
                  {plan.duration.months === 1 ? "mês" : "meses"}
                </p>
                <strong>{formatCurrency(plan.totalPriceInCents)}</strong>
                <small>{formatCurrency(plan.equivalentMonthlyPriceInCents)} por mês</small>
                <p>
                  {plan.allowRollover
                    ? "Saldo com acúmulo habilitado."
                    : "Saldo expira ao fim de cada ciclo."}
                </p>
                <p className="pricing-note">{plan.expirationPolicy}</p>
                <form action={subscribeToPlanAction} className="plan-action">
                  <input type="hidden" name="planId" value={plan.id} />
                  <p className="plan-helper">
                    {session
                      ? "Ao contratar, sua assinatura já é criada e você segue para o seu painel."
                      : "Crie sua conta ou entre para contratar este plano com segurança."}
                  </p>
                  <button type="submit" className="button button-primary">
                    {session ? "Contratar este plano" : "Criar conta para contratar"}
                  </button>
                </form>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="stack-lg">
        <SectionTitle
          title="Quadro comercial"
          description="White board pronto para vocês preencherem as opções finais, prazos, campanhas e observações sem mexer na estrutura da página."
        />

        <div className="whiteboard-grid">
          {commercialBoard.map((column) => (
            <article key={column.title} className="whiteboard-card">
              <span className="eyebrow">Editable</span>
              <h3>{column.title}</h3>
              <ul className="whiteboard-list">
                {column.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="card feature-board">
        <SectionTitle
          title="Base pronta para crescer"
          description="A aplicação já trabalha com autenticação, catálogo de planos, contratação real e separação de perfis."
        />

        <div className="feature-grid">
          <div>
            <h3>Cliente</h3>
            <p>Painel com assinatura real, ciclo atual, saldo do mês, pedidos e extrato.</p>
          </div>
          <div>
            <h3>Administrador</h3>
            <p>Gestão de planos e base preparada para evoluir pedidos, ajustes e operação comercial.</p>
          </div>
          <div>
            <h3>Motor de regras</h3>
            <p>Funções de ciclo, liberação mensal, expiração, pedido e estorno já estruturadas.</p>
          </div>
          <div>
            <h3>Apresentação</h3>
            <p>Uma home mais limpa, mais vendável e com linguagem mais compatível com um produto profissional.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
