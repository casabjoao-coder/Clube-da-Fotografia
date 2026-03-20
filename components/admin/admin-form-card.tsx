"use client";

import { useActionState } from "react";
import type { AdminActionState } from "@/app/actions/admin";

interface AdminFormCardProps {
  title: string;
  description: string;
  submitLabel: string;
  action: (
    state: AdminActionState,
    formData: FormData
  ) => Promise<AdminActionState>;
  children: React.ReactNode;
}

const initialState: AdminActionState = {
  success: false,
  message: ""
};

export function AdminFormCard({
  title,
  description,
  submitLabel,
  action,
  children
}: AdminFormCardProps) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <article className="card">
      <div className="section-heading">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>

      <form action={formAction} className="auth-form">
        {children}

        <button type="submit" className="button button-primary" disabled={pending}>
          {pending ? "Salvando..." : submitLabel}
        </button>

        {state.message ? (
          <p className={state.success ? "form-message form-success" : "form-message form-error"}>
            {state.message}
          </p>
        ) : null}
      </form>
    </article>
  );
}
