import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from "viem";

// Traduce los errores del contrato a mensajes que entiende cualquier persona.
const MESSAGES: Record<string, string> = {
  NotAMerchant: "Esta cuenta no es un comercio registrado.",
  AlreadyAMerchant: "Esa cuenta ya es un comercio de la red.",
  InvalidAddress: "La dirección no es válida.",
  InvalidAmount: "La cantidad debe ser mayor que cero.",
  EmptyText: "Completa el nombre.",
  UnknownMerchant: "Ese comercio no existe.",
  MerchantInactive: "El comercio está suspendido y no puede entregar puntos nuevos.",
  UnknownMission: "Esa misión no existe.",
  MissionInactive: "La misión está desactivada.",
  UnknownReward: "Ese premio no existe.",
  RewardInactive: "El premio está desactivado.",
  NotYourItem: "No puedes modificar algo que pertenece a otro comercio o vendedor.",
  CannotRewardYourself: "Un comercio no puede darse puntos a sí mismo.",
  UnknownListing: "Esa venta no existe.",
  ListingNotActive: "Esa venta ya no está disponible.",
  WrongPrice: "El monto enviado no coincide con el precio.",
  CannotBuyOwnListing: "No puedes comprar tu propia venta.",
  PaymentFailed: "No se pudo enviar el pago al vendedor.",
  ERC1155InsufficientBalance: "No tienes puntos suficientes.",
  ERC1155InvalidReceiver: "Esa dirección no puede recibir puntos.",
  ERC1155MissingApprovalForAll: "No tienes permiso para mover esos puntos.",
  OwnableUnauthorizedAccount: "Solo el administrador de la plataforma puede hacer esto.",
};

export function friendlyError(error: unknown): string {
  if (error instanceof BaseError) {
    if (error.walk((e) => e instanceof UserRejectedRequestError)) {
      return "Cancelaste la operación en la wallet.";
    }
    const revert = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError) {
      const name = revert.data?.errorName;
      if (name && MESSAGES[name]) return MESSAGES[name];
    }
    if (/insufficient funds/i.test(error.message)) {
      return "No tienes AVAX suficiente para pagar la comisión. Pide más en el faucet.";
    }
    if (/user (rejected|denied)/i.test(error.message)) {
      return "Cancelaste la operación en la wallet.";
    }
    return error.shortMessage;
  }
  return error instanceof Error ? error.message : String(error);
}
