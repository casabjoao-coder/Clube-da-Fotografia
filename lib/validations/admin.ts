import { z } from "zod";

export const monthlyAllowanceSchema = z.object({
  name: z.string().min(2, "Informe um nome para a franquia."),
  photoLimit: z.coerce
    .number()
    .int("Use apenas números inteiros.")
    .positive("A quantidade de fotos deve ser maior que zero.")
});

export const planDurationSchema = z.object({
  name: z.string().min(2, "Informe um nome para a duração."),
  months: z.coerce
    .number()
    .int("Use apenas números inteiros.")
    .positive("A duração deve ser maior que zero.")
});

export const planSchema = z.object({
  commercialName: z.string().min(3, "Informe o nome comercial."),
  monthlyAllowanceId: z.string().min(1, "Selecione a franquia."),
  durationId: z.string().min(1, "Selecione a duração."),
  totalPriceInCents: z.coerce
    .number()
    .int("Use apenas números inteiros.")
    .nonnegative("O valor total não pode ser negativo."),
  equivalentMonthlyPriceInCents: z.coerce
    .number()
    .int("Use apenas números inteiros.")
    .nonnegative("O valor mensal não pode ser negativo."),
  expirationPolicy: z.string().min(5, "Descreva a regra de expiração."),
  allowRollover: z.coerce.boolean().default(false),
  releaseAllCreditsUpfront: z.coerce.boolean().default(false),
  status: z.enum(["ATIVO", "INATIVO"])
});

export const extraCreditsSchema = z.object({
  subscriptionId: z.string().min(1, "Selecione a assinatura."),
  quantity: z.coerce
    .number()
    .int("Use apenas números inteiros.")
    .positive("A quantidade de fotos deve ser maior que zero."),
  description: z.string().min(5, "Descreva a compra extra.")
});
