import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { getCurrentSession } from "@/lib/auth/session";
import { logoutAction } from "@/app/actions/auth";

const links = [
  { href: "/", label: "Início" },
  { href: "/entrar", label: "Entrar" },
  { href: "/cadastro", label: "Criar conta" }
] as const;

export async function Header() {
  const session = await getCurrentSession().catch(() => null);

  return (
    <header className="shell site-header">
      <Link href="/" className="brand" aria-label="Fotografe Mais">
        <BrandLogo compact />
      </Link>

      <div className="header-actions">
        <nav className="nav">
          {links.slice(0, 1).map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>

        {session ? (
          <div className="nav auth-nav">
            <span className="user-greeting">Olá, {session.user.fullName.split(" ")[0]}</span>
            {session.user.role === "ADMIN" ? (
              <Link href="/admin" className="button button-secondary">
                Painel admin
              </Link>
            ) : null}
            <form action={logoutAction}>
              <button type="submit" className="button button-secondary">
                Sair
              </button>
            </form>
          </div>
        ) : (
          <div className="nav auth-nav auth-nav-public">
            <Link href="/entrar" className="header-link-plain">
              Entrar
            </Link>

            <div className="auth-cta-switcher" aria-label="Acesso da conta">
              <div className="auth-cta-track">
                <Link href="/cadastro" className="auth-cta-face auth-cta-primary">
                  Criar conta
                </Link>
                <Link href="/entrar" className="auth-cta-face auth-cta-secondary">
                  Entrar
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
