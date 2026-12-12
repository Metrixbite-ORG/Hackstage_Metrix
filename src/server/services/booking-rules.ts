import type { BookingStatus } from "@/generated/prisma/enums";
import { DEFAULT_TALENT_COMMISSION_RATE } from "@/config/plans";

/** Allowed booking transitions. Validated server-side for every state change. */
export const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  REQUESTED: ["AWAITING_CONFIRMATION", "NEGOTIATING", "DECLINED", "CANCELLED"],
  NEGOTIATING: ["AWAITING_CONFIRMATION", "DECLINED", "CANCELLED"],
  AWAITING_CONFIRMATION: ["CONFIRMED", "AWAITING_PAYMENT", "NEGOTIATING", "AWAITING_CONFIRMATION", "CANCELLED"],
  AWAITING_PAYMENT: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["IN_PROGRESS", "COMPLETED", "CANCELLED", "DISPUTED"],
  IN_PROGRESS: ["COMPLETED", "DISPUTED"],
  COMPLETED: ["DISPUTED"],
  CANCELLED: [],
  DECLINED: [],
  DISPUTED: [],
};

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return BOOKING_TRANSITIONS[from].includes(to);
}

export type BookingRole = "client" | "talent";

/** Which side may trigger each target state. Prevents e.g. a talent confirming their own offer. */
export const ACTOR_FOR_TARGET: Partial<Record<BookingStatus, BookingRole[]>> = {
  AWAITING_CONFIRMATION: ["talent"], // talent sends/accepts terms as an offer
  DECLINED: ["talent"],
  NEGOTIATING: ["client"], // client declines an offer, negotiation continues
  AWAITING_PAYMENT: ["client"], // client accepts the offer when payments are enabled
  CONFIRMED: ["client"], // client accepts the offer (or completes the payment)
  CANCELLED: ["client", "talent"],
  COMPLETED: ["client", "talent"],
};

export function actorAllowed(role: BookingRole, to: BookingStatus): boolean {
  return ACTOR_FOR_TARGET[to]?.includes(role) ?? false;
}

/** Commission math in integer minor units; rate is persisted per transaction when payments exist. */
export function computeCommission(amountMinor: number, rate = DEFAULT_TALENT_COMMISSION_RATE) {
  if (!Number.isInteger(amountMinor) || amountMinor < 0) throw new Error("amount must be a non-negative integer (minor units)");
  if (rate < 0 || rate > 1) throw new Error("invalid commission rate");
  const fee = Math.round(amountMinor * rate);
  return { grossMinor: amountMinor, feeMinor: fee, netMinor: amountMinor - fee, rate };
}
