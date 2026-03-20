import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";

export default async function RecuperarSenhaLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getCurrentSession().catch(() => null);

  if (session) {
    redirect(session.user.role === "ADMIN" ? "/admin" : "/cliente");
  }

  return children;
}
