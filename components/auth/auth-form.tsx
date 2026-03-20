"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import type { AuthActionState } from "@/app/actions/auth";

interface AuthField {
  name: string;
  label: string;
  type: string;
  placeholder: string;
}

interface AuthFormProps {
  title: string;
  description: string;
  submitLabel: string;
  action: (
    state: AuthActionState,
    formData: FormData
  ) => Promise<AuthActionState>;
  fields: AuthField[];
}

const initialState: AuthActionState = {
  success: false,
  message: ""
};

const phoneCountryOptions = [
  { code: "+55", label: "Brasil" },
  { code: "+1", label: "Estados Unidos" },
  { code: "+7", label: "Cazaquistao / Russia" },
  { code: "+20", label: "Egito" },
  { code: "+27", label: "Africa do Sul" },
  { code: "+31", label: "Paises Baixos" },
  { code: "+351", label: "Portugal" },
  { code: "+34", label: "Espanha" },
  { code: "+44", label: "Reino Unido" },
  { code: "+33", label: "França" },
  { code: "+49", label: "Alemanha" },
  { code: "+39", label: "Itália" },
  { code: "+41", label: "Suica" },
  { code: "+43", label: "Austria" },
  { code: "+47", label: "Noruega" },
  { code: "+48", label: "Polonia" },
  { code: "+52", label: "México" },
  { code: "+54", label: "Argentina" }
];

function formatWithGroups(digits: string, groups: number[]) {
  const parts: string[] = [];
  let cursor = 0;

  for (const group of groups) {
    if (cursor >= digits.length) {
      break;
    }

    parts.push(digits.slice(cursor, cursor + group));
    cursor += group;
  }

  if (cursor < digits.length) {
    parts.push(digits.slice(cursor));
  }

  return parts.join(" ");
}

function formatPhoneByCountry(countryCode: string, rawValue: string) {
  const digits = rawValue.replace(/\D/g, "");

  switch (countryCode) {
    case "+55": {
      const limited = digits.slice(0, 11);
      const ddd = limited.slice(0, 2);
      const middle = limited.length > 10 ? limited.slice(2, 7) : limited.slice(2, 6);
      const end = limited.length > 10 ? limited.slice(7, 11) : limited.slice(6, 10);

      if (!ddd) {
        return "";
      }

      if (!middle) {
        return `(${ddd}`;
      }

      return `(${ddd}) ${middle}${end ? `-${end}` : ""}`;
    }
    case "+1": {
      const limited = digits.slice(0, 10);
      const area = limited.slice(0, 3);
      const prefix = limited.slice(3, 6);
      const line = limited.slice(6, 10);

      if (!area) {
        return "";
      }

      if (!prefix) {
        return `(${area}`;
      }

      return `(${area}) ${prefix}${line ? `-${line}` : ""}`;
    }
    case "+351":
      return formatWithGroups(digits.slice(0, 9), [3, 3, 3]);
    case "+44":
      return formatWithGroups(digits.slice(0, 10), [4, 3, 3]);
    case "+34":
      return formatWithGroups(digits.slice(0, 9), [3, 3, 3]);
    case "+33":
      return formatWithGroups(digits.slice(0, 9), [1, 2, 2, 2, 2]);
    case "+49":
      return formatWithGroups(digits.slice(0, 11), [3, 3, 5]);
    case "+39":
      return formatWithGroups(digits.slice(0, 10), [3, 3, 4]);
    case "+52":
      return formatWithGroups(digits.slice(0, 10), [2, 4, 4]);
    case "+54":
      return formatWithGroups(digits.slice(0, 10), [2, 4, 4]);
    default:
      return formatWithGroups(digits.slice(0, 12), [3, 3, 3, 3]);
  }
}

function getPhonePlaceholder(countryCode: string) {
  switch (countryCode) {
    case "+55":
      return "(11) 99999-9999";
    case "+1":
      return "(201) 555-0123";
    case "+351":
      return "912 345 678";
    case "+44":
      return "7400 123 456";
    case "+34":
      return "612 345 678";
    case "+33":
      return "6 12 34 56 78";
    default:
      return "Digite seu numero";
  }
}

export function AuthForm({
  title,
  description,
  submitLabel,
  action,
  fields
}: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [phoneCountryCode, setPhoneCountryCode] = useState("+55");
  const [phoneCountryMenuOpen, setPhoneCountryMenuOpen] = useState(false);
  const [phoneCountryQuery, setPhoneCountryQuery] = useState("");
  const [phoneValue, setPhoneValue] = useState("");
  const countryPickerRef = useRef<HTMLDivElement | null>(null);

  const filteredPhoneCountryOptions = useMemo(() => {
    const normalizedQuery = phoneCountryQuery.trim().toLowerCase();

    if (!normalizedQuery) {
      return phoneCountryOptions;
    }

    return phoneCountryOptions.filter((option) => {
      const normalizedLabel = option.label.toLowerCase();
      return (
        normalizedLabel.includes(normalizedQuery) ||
        option.code.includes(normalizedQuery)
      );
    });
  }, [phoneCountryQuery]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (!countryPickerRef.current) {
        return;
      }

      const target = event.target as Node;

      if (!countryPickerRef.current.contains(target)) {
        setPhoneCountryMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, []);

  useEffect(() => {
    if (!phoneCountryMenuOpen) {
      setPhoneCountryQuery("");
    }
  }, [phoneCountryMenuOpen]);

  useEffect(() => {
    setPhoneValue((current) => formatPhoneByCountry(phoneCountryCode, current));
  }, [phoneCountryCode]);

  function renderField(field: AuthField) {
    if (field.name === "phone") {
      return (
        <label key={field.name} className="field">
          <span>{field.label}</span>
          <div className="phone-row">
            <div className="phone-country-picker" ref={countryPickerRef}>
              <input type="hidden" name="phoneCountryCode" value={phoneCountryCode} />
              <button
                type="button"
                className="phone-country-trigger"
                aria-haspopup="listbox"
                aria-expanded={phoneCountryMenuOpen}
                onClick={() => setPhoneCountryMenuOpen((current) => !current)}
              >
                {phoneCountryCode}
              </button>

              {phoneCountryMenuOpen ? (
                <div className="phone-country-popover">
                  <div className="phone-country-menu" role="listbox" aria-label="Selecionar DDI">
                    <div className="phone-country-search">
                      <input
                        type="text"
                        value={phoneCountryQuery}
                        onChange={(event) => setPhoneCountryQuery(event.target.value)}
                        placeholder="Buscar pais ou DDI"
                        aria-label="Buscar pais ou DDI"
                      />
                    </div>

                    <div className="phone-country-options">
                      {filteredPhoneCountryOptions.length === 0 ? (
                        <div className="phone-country-empty">
                          Nenhum pais encontrado para essa busca.
                        </div>
                      ) : (
                        filteredPhoneCountryOptions.map((option) => (
                          <button
                            key={`${option.code}-${option.label}`}
                            type="button"
                            className={
                              option.code === phoneCountryCode
                                ? "phone-country-option phone-country-option-active"
                                : "phone-country-option"
                            }
                            onClick={() => {
                              setPhoneCountryCode(option.code);
                              setPhoneCountryMenuOpen(false);
                            }}
                          >
                            <strong>{option.code}</strong>
                            <span>{option.label}</span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
            <input
              name={field.name}
              type={field.type}
              inputMode="tel"
              autoComplete="tel-national"
              placeholder={getPhonePlaceholder(phoneCountryCode)}
              value={phoneValue}
              onChange={(event) =>
                setPhoneValue(formatPhoneByCountry(phoneCountryCode, event.target.value))
              }
              required
            />
          </div>
        </label>
      );
    }

    return (
      <label key={field.name} className="field">
        <span>{field.label}</span>
        <input
          name={field.name}
          type={field.type}
          placeholder={field.placeholder}
          required
        />
      </label>
    );
  }

  return (
    <section className="auth-shell">
      <article className="card auth-card">
        <div className="section-heading">
          <h1>{title}</h1>
          <p>{description}</p>
        </div>

        <form action={formAction} className="auth-form">
          {fields.map(renderField)}

          <button type="submit" className="button button-primary" disabled={pending}>
            {pending ? "Processando..." : submitLabel}
          </button>

          {state.message ? (
            <p className={state.success ? "form-message form-success" : "form-message form-error"}>
              {state.message}
            </p>
          ) : null}
        </form>
      </article>
    </section>
  );
}
