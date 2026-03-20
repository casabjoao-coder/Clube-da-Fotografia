import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().min(3, "Informe seu nome completo."),
  phone: z.string().min(8, "Informe um telefone válido."),
  email: z.string().email("Informe um e-mail válido."),
  password: z
    .string()
    .min(8, "A senha deve ter pelo menos 8 caracteres.")
    .max(64, "A senha deve ter no máximo 64 caracteres."),
  confirmPassword: z.string().min(1, "Confirme sua senha.")
}).refine((data) => data.password === data.confirmPassword, {
  message: "As senhas não coincidem.",
  path: ["confirmPassword"]
});

export const loginSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  password: z.string().min(1, "Informe sua senha.")
});

export const requestResetSchema = z.object({
  email: z.string().email("Informe um e-mail válido.")
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Token inválido."),
  password: z
    .string()
    .min(8, "A nova senha deve ter pelo menos 8 caracteres.")
    .max(64, "A nova senha deve ter no máximo 64 caracteres."),
  confirmPassword: z.string().min(1, "Confirme a nova senha.")
}).refine((data) => data.password === data.confirmPassword, {
  message: "As senhas não coincidem.",
  path: ["confirmPassword"]
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RequestResetInput = z.infer<typeof requestResetSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
