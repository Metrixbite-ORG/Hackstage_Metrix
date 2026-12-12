import type { ApplicationStatus, OpportunityStatus } from "@/generated/prisma/enums";

export const ACTIVE_APPLICATION_STATUSES: ApplicationStatus[] = ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "NEGOTIATION", "ACCEPTED"];

/** Statuses a publisher may set. Final hiring decisions are always made by humans. */
export const PUBLISHER_SETTABLE: ApplicationStatus[] = ["UNDER_REVIEW", "SHORTLISTED", "NEGOTIATION", "ACCEPTED", "REJECTED"];

export function publisherCanSet(from: ApplicationStatus, to: ApplicationStatus) {
  return from !== "WITHDRAWN" && from !== to && PUBLISHER_SETTABLE.includes(to);
}

export function talentCanWithdraw(from: ApplicationStatus) {
  return from === "SUBMITTED" || from === "UNDER_REVIEW" || from === "SHORTLISTED" || from === "NEGOTIATION";
}

export type ApplyCheck =
  | { ok: true; revive: boolean }
  | { ok: false; reason: "closed" | "own" | "duplicate" };

/**
 * Decides whether a talent may apply. One row per (opportunity, talent): an existing
 * withdrawn application is revived instead of duplicated.
 */
export function checkCanApply(opts: {
  opportunityStatus: OpportunityStatus;
  deadline: Date | null;
  now?: Date;
  isOwnOpportunity: boolean;
  existingStatus: ApplicationStatus | null;
}): ApplyCheck {
  const now = opts.now ?? new Date();
  if (opts.opportunityStatus !== "PUBLISHED" || (opts.deadline && opts.deadline < now)) return { ok: false, reason: "closed" };
  if (opts.isOwnOpportunity) return { ok: false, reason: "own" };
  if (opts.existingStatus && opts.existingStatus !== "WITHDRAWN") return { ok: false, reason: "duplicate" };
  return { ok: true, revive: opts.existingStatus === "WITHDRAWN" };
}
