"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetAction, resetPasswordAction } from "@/app/actions/auth";

const initialState = {
  success: false,
  message: ""
};

export default function RecuperarSenhaPage() {
  const [requestState, requestAction, requestPending] = useActionState(
    requestPasswordResetAction,
    initialState
  );
  const [resetState, resetAction, resetPending] = useActionState(
    resetPasswordAction,
    initialState
  );

  return (
    <div className="summary-grid auth-grid">
      <article className="card auth-card">
        <div className="section-heading">
          <h1>Recuperar senha</h1>
          <p>Informe seu e-mail para gerar um token de redefinição.</p>
        </div>

        <form action={requestAction} className="auth-form">
          <label className="field">
            <span>E-mail</span>
            <input name="email" type="email" placeholder="voce@exemplo.com" required />
          </label>

          <button type="submit" className="button button-primary" disabled={requestPending}>
            {requestPending ? "Processando..." : "Gerar token"}
          </button>

          {requestState.message ? (
            <p className={requestState.success ? "form-message form-success" : "form-message form-error"}>
              {requestState.message}
            </p>
          ) : null}
        </form>
      </article>

      <article className="card auth-card">
        <div className="section-heading">
          <h2>Definir nova senha</h2>
          <p>Use o token gerado para concluir a redefinição.</p>
        </div>

        <form action={resetAction} className="auth-form">
          <label className="field">
            <span>Token</span>
            <input name="token" type="text" placeholder="Cole o token recebido" required />
          </label>

          <label className="field">
            <span>Nova senha</span>
            <input name="password" type="password" placeholder="Digite sua nova senha" required />
          </label>

          <label className="field">
            <span>Confirmar nova senha</span>
            <input
              name="confirmPassword"
              type="password"
              placeholder="Repita sua nova senha"
              required
            />
          </label>

          <button type="submit" className="button button-primary" disabled={resetPending}>
            {resetPending ? "Processando..." : "Redefinir senha"}
          </button>

          {resetState.message ? (
            <p className={resetState.success ? "form-message form-success" : "form-message form-error"}>
              {resetState.message}
            </p>
          ) : null}
        </form>
      </article>

      <p className="auth-links auth-links-wide">
        <Link href="/entrar">Voltar para entrar</Link> • <Link href="/cadastro">Criar conta</Link>
      </p>
    </div>
  );
}
