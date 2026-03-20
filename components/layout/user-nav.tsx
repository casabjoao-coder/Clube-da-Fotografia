import Link from "next/link";
import { getCurrentSession } from "@/lib/auth/session";
import { logoutAction } from "@/app/actions/auth";

export async function UserNav() {
  const session = await getCurrentSession().catch(() => null);

  if (!session) {
    return (
      <div className="nav auth-nav">
        <Link href="/entrar">Entrar</Link>
        <Link href="/cadastro" className="button button-secondary">
          Criar conta
        </Link>
      </div>
    );
  }

  return (
    <div className="nav auth-nav">
      <span className="user-greeting">Olá, {session.user.fullName.split(" ")[0]}</span>
      <form action={logoutAction}>
        <button type="submit" className="button button-secondary">
          Sair
        </button>
      </form>
    </div>
  );
}
