"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  loginSchema,
  registerSchema,
  requestResetSchema,
  resetPasswordSchema
} from "@/lib/validations/auth";

export interface AuthActionState {
  success: boolean;
  message: string;
}

const defaultState: AuthActionState = {
  success: false,
  message: ""
};

function getFieldValue(formData: FormData, field: string) {
  return String(formData.get(field) ?? "").trim();
}

function normalizePhone(countryCode: string, phone: string) {
  const normalizedCountryCode = countryCode || "+55";
  const normalizedPhone = phone.replace(/\s+/g, " ").trim();
  return `${normalizedCountryCode} ${normalizedPhone}`.trim();
}

export async function registerAction(
  _prevState: AuthActionState = defaultState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    fullName: getFieldValue(formData, "fullName"),
    phone: normalizePhone(
      getFieldValue(formData, "phoneCountryCode"),
      getFieldValue(formData, "phone")
    ),
    email: getFieldValue(formData, "email").toLowerCase(),
    password: getFieldValue(formData, "password"),
    confirmPassword: getFieldValue(formData, "confirmPassword")
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Não foi possível concluir o cadastro."
    };
  }

  const existingUser = await prisma.user.findUnique({
    where: {
      email: parsed.data.email
    }
  });

  if (existingUser) {
    return {
      success: false,
      message: "Já existe uma conta com este e-mail."
    };
  }

  const user = await prisma.user.create({
    data: {
      role: "CLIENTE",
      fullName: parsed.data.fullName,
      phone: parsed.data.phone,
      email: parsed.data.email,
      passwordHash: hashPassword(parsed.data.password)
    }
  });

  await createSession(user.id);
  redirect("/cliente");
}

export async function loginAction(
  _prevState: AuthActionState = defaultState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: getFieldValue(formData, "email").toLowerCase(),
    password: getFieldValue(formData, "password")
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Não foi possível entrar."
    };
  }

  const user = await prisma.user.findUnique({
    where: {
      email: parsed.data.email
    }
  });

  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return {
      success: false,
      message: "E-mail ou senha inválidos."
    };
  }

  if (!user.isActive) {
    return {
      success: false,
      message: "Sua conta está desativada. Fale com a equipe da Fotografe Mais."
    };
  }

  await createSession(user.id);
  redirect(user.role === "ADMIN" ? "/admin" : "/cliente");
}

export async function requestPasswordResetAction(
  _prevState: AuthActionState = defaultState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = requestResetSchema.safeParse({
    email: getFieldValue(formData, "email").toLowerCase()
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Não foi possível processar sua solicitação."
    };
  }

  const user = await prisma.user.findUnique({
    where: {
      email: parsed.data.email
    }
  });

  if (!user) {
    return {
      success: true,
      message: "Se o e-mail existir, enviaremos as instruções de recuperação."
    };
  }

  const token = randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60);

  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({
      where: {
        userId: user.id,
        usedAt: null
      },
      data: {
        usedAt: new Date()
      }
    }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt
      }
    })
  ]);

  return {
    success: true,
    message: `Token gerado para demonstração: ${token}`
  };
}

export async function resetPasswordAction(
  _prevState: AuthActionState = defaultState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    token: getFieldValue(formData, "token"),
    password: getFieldValue(formData, "password"),
    confirmPassword: getFieldValue(formData, "confirmPassword")
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Não foi possível redefinir a senha."
    };
  }

  const resetToken = await prisma.passwordResetToken.findFirst({
    where: {
      token: parsed.data.token,
      usedAt: null,
      expiresAt: {
        gt: new Date()
      }
    }
  });

  if (!resetToken) {
    return {
      success: false,
      message: "Token inválido ou expirado."
    };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: {
        id: resetToken.userId
      },
      data: {
        passwordHash: hashPassword(parsed.data.password)
      }
    }),
    prisma.passwordResetToken.update({
      where: {
        id: resetToken.id
      },
      data: {
        usedAt: new Date()
      }
    }),
    prisma.passwordResetToken.updateMany({
      where: {
        userId: resetToken.userId,
        usedAt: null
      },
      data: {
        usedAt: new Date()
      }
    }),
    prisma.session.deleteMany({
      where: {
        userId: resetToken.userId
      }
    })
  ]);

  return {
    success: true,
    message: "Senha redefinida com sucesso. Agora você já pode entrar."
  };
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
