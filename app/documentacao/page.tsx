import { SectionTitle } from "@/components/ui/section-title";

const sections = [
  {
    title: "Franquia mensal",
    body:
      "A quantidade contratada representa o limite de fotos que entra em cada ciclo mensal. Exemplo: 30 fotos por mês durante 3 meses significa 30 fotos no ciclo 1, 30 no ciclo 2 e 30 no ciclo 3."
  },
  {
    title: "Duração do contrato",
    body:
      "A duração define quantos ciclos mensais existem. Um plano de 6 meses gera 6 ciclos consecutivos. O contrato termina no último dia do último ciclo."
  },
  {
    title: "Início e fim do ciclo",
    body:
      "Se a assinatura começa em 10 de abril, o ciclo 1 vai de 10/04 a 09/05, o ciclo 2 vai de 10/05 a 09/06 e assim por diante."
  },
  {
    title: "Expiração e acúmulo",
    body:
      "Por padrão, o saldo não utilizado expira ao final do ciclo. Se o plano permitir acúmulo, o saldo remanescente entra no ciclo seguinte como rollover."
  },
  {
    title: "Pedidos e estorno",
    body:
      "Pedidos só podem usar o saldo do ciclo atual. Se forem cancelados antes da produção, o saldo volta ao mesmo ciclo. Depois da produção, o saldo não retorna."
  },
  {
    title: "Proteções contra falhas",
    body:
      "O motor trava liberação duplicada do mesmo ciclo, impede saldo negativo, barra pedidos acima do disponível e não devolve saldo para ciclo encerrado."
  }
];

export default function DocumentacaoPage() {
  return (
    <div className="stack-xl">
      <section className="dashboard-hero">
        <div>
          <span className="badge">Documentação resumida</span>
          <h1>Regras centrais do Clube da Fotografia</h1>
          <p>
            Esta página apresenta a visão executiva. A documentação detalhada também está
            disponível nos arquivos do projeto para orientar implantação e manutenção.
          </p>
        </div>
      </section>

      <section className="stack-lg">
        <SectionTitle
          title="Pontos críticos"
          description="Regras escritas em português simples para equipe comercial, operacional e técnica."
        />

        <div className="feature-grid">
          {sections.map((section) => (
            <article key={section.title} className="card">
              <h3>{section.title}</h3>
              <p>{section.body}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
