import type { Metadata } from "next";
import { Header } from "@/components/layout/header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clube da Fotografia",
  description: "Plataforma de assinatura da Fotografe Mais."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <div className="page-bg" />
        <Header />
        <main className="shell">{children}</main>
      </body>
    </html>
  );
}
