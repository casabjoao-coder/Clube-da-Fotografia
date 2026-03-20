import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";

interface PaymentSimulationPageProps {
  params: Promise<{
    referenceCode: string;
  }>;
}

export default async function PaymentSimulationPage({
  params
}: PaymentSimulationPageProps) {
  const { referenceCode } = await params;
  const payment = await prisma.payment.findUnique({
    where: {
      referenceCode
    }
  });

  if (!payment) {
    return (
      <div className="stack-lg">
        <section className="dashboard-hero">
          <div>
            <span className="badge">Pagamento</span>
            <h1>Checkout não encontrado</h1>
            <p>Essa referência de pagamento não existe ou já foi removida.</p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <section className="dashboard-hero">
        <div>
          <span className="badge">Simulação PagBank</span>
          <h1>Checkout de assinatura preparado</h1>
          <p>
            A estrutura interna já está pronta para a assinatura recorrente.
            Nesta fase, a tela é uma simulação controlada antes da integração
            real do PagBank.
          </p>
        </div>
      </section>

      <section className="summary-grid">
        <article className="card">
          <h3>Resumo do pagamento</h3>
          <p>{payment.description}</p>
          <p>Valor: {formatCurrency(payment.amountInCents)}</p>
          <p>Status: {payment.status}</p>
          <p>Referência: {payment.referenceCode}</p>
        </article>

        <article className="card">
          <h3>Próximo passo</h3>
          <p>
            Quando ligarmos a API oficial do PagBank, este checkout vai apontar
            para a recorrência real do plano.
          </p>
          <Link href="/cliente" className="button button-primary">
            Voltar para a área do cliente
          </Link>
        </article>
      </section>
    </div>
  );
}
