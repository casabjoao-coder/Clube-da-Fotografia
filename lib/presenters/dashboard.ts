export function formatSubscriptionStatus(status: string) {
  switch (status) {
    case "PENDENTE":
      return "Pendente";
    case "ATIVA":
      return "Ativa";
    case "PAUSADA":
      return "Pausada";
    case "VENCIDA":
      return "Vencida";
    case "CANCELADA":
      return "Cancelada";
    default:
      return status;
  }
}

export function formatOrderStatus(status: string) {
  switch (status) {
    case "AGUARDANDO_ENVIO":
      return "Aguardando envio das fotos";
    case "AGUARDANDO_CONFIRMACAO":
      return "Aguardando confirmacao";
    case "EM_PRODUCAO":
      return "Em producao";
    case "PRONTO":
      return "Pronto";
    case "ENTREGUE":
      return "Entregue";
    case "CANCELADO":
      return "Cancelado";
    default:
      return status;
  }
}

export function formatLedgerType(type: string, referenceType?: string | null) {
  if (referenceType === "EXTRA_CREDITS") {
    return "Compra extra de fotos";
  }

  switch (type) {
    case "FRANQUIA_LIBERADA":
      return "Franquia liberada";
    case "FOTOS_UTILIZADAS":
      return "Fotos utilizadas";
    case "FOTOS_EXPIRADAS":
      return "Fotos expiradas";
    case "ESTORNO":
      return "Estorno";
    case "BONUS_MANUAL":
      return "Bonus manual";
    case "AJUSTE_MANUAL":
      return "Ajuste manual";
    case "RENOVACAO":
      return "Renovacao";
    case "CANCELAMENTO":
      return "Cancelamento";
    default:
      return type;
  }
}
