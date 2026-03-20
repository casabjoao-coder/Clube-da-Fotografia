import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth/auth-form";
import { getCurrentSession } from "@/lib/auth/session";

export default async function CadastroPage() {
  const session = await getCurrentSession().catch(() => null);

  if (session) {
    redirect(session.user.role === "ADMIN" ? "/admin" : "/cliente");
  }

  return (
    <div className="stack-lg">
      <AuthForm
        title="Criar conta"
        description="Preencha seus dados para acompanhar seu plano, saldo e pedidos."
        submitLabel="Criar conta"
        action={registerAction}
        fields={[
          {
            name: "fullName",
            label: "Nome completo",
            type: "text",
            placeholder: "Seu nome completo"
          },
          {
            name: "phone",
            label: "Telefone",
            type: "tel",
            placeholder: "(00) 00000-0000"
          },
          {
            name: "email",
            label: "E-mail",
            type: "email",
            placeholder: "voce@exemplo.com"
          },
          {
            name: "password",
            label: "Senha",
            type: "password",
            placeholder: "Crie uma senha segura"
          },
          {
            name: "confirmPassword",
            label: "Confirmar senha",
            type: "password",
            placeholder: "Repita sua senha"
          }
        ]}
      />

      <p className="auth-links">
        Já tem conta? <Link href="/entrar">Entrar agora</Link>
      </p>
    </div>
  );
}
