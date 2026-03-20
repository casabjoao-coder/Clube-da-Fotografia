import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth/auth-form";
import { getCurrentSession } from "@/lib/auth/session";

export default async function EntrarPage() {
  const session = await getCurrentSession().catch(() => null);

  if (session) {
    redirect(session.user.role === "ADMIN" ? "/admin" : "/cliente");
  }

  return (
    <div className="stack-lg">
      <AuthForm
        title="Entrar na sua conta"
        description="Acesse sua área do cliente com e-mail e senha."
        submitLabel="Entrar"
        action={loginAction}
        fields={[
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
            placeholder: "Digite sua senha"
          }
        ]}
      />

      <p className="auth-links">
        <Link href="/cadastro">Criar conta</Link> •{" "}
        <Link href="/recuperar-senha">Esqueci minha senha</Link>
      </p>
    </div>
  );
}
