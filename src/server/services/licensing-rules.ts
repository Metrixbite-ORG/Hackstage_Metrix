import type { CompensationStatus, LicenseRequestStatus, LicenseStatus, RightsCategory, RightsCheckStatus } from "@/generated/prisma/enums";

/** Every license request carries one review record per rights category. */
export const RIGHTS_CATEGORIES: RightsCategory[] = ["COPYRIGHT", "MUSIC", "PERFORMER", "IMAGE_PRIVACY", "EVENT_RESTRICTIONS", "THIRD_PARTY"];

const CLEARED: RightsCheckStatus[] = ["VERIFIED", "NOT_APPLICABLE"];

/** Decisions that change legal standing require an explanation or evidence reference. */
export function decisionNeedsNote(status: RightsCheckStatus) {
  return status === "VERIFIED" || status === "NOT_APPLICABLE" || status === "REJECTED";
}

export function rightsCleared(checks: { category: RightsCategory; status: RightsCheckStatus }[]) {
  return RIGHTS_CATEGORIES.every((c) => checks.some((k) => k.category === c && CLEARED.includes(k.status)));
}

export type LicenseFacts = {
  requestStatus: LicenseRequestStatus;
  checks: { category: RightsCategory; status: RightsCheckStatus }[];
  compensationStatus: CompensationStatus;
  activatedAt: Date | null;
  endDate: Date | null;
  revoked?: boolean;
  now?: Date;
};

/**
 * A license becomes active only when (1) the creator accepted the terms, (2) every rights
 * category is verified or not applicable, and (3) any agreed compensation is settled.
 */
export function canActivate(f: LicenseFacts): { ok: boolean; reasons: ("permission" | "rights" | "compensation" | "rejected" | "expired")[] } {
  const reasons: ("permission" | "rights" | "compensation" | "rejected" | "expired")[] = [];
  if (f.requestStatus !== "ACCEPTED") reasons.push("permission");
  if (f.checks.some((c) => c.status === "REJECTED")) reasons.push("rejected");
  else if (!rightsCleared(f.checks)) reasons.push("rights");
  if (f.compensationStatus === "PENDING") reasons.push("compensation");
  if (f.endDate && f.endDate < (f.now ?? new Date())) reasons.push("expired");
  return { ok: reasons.length === 0, reasons };
}

export function deriveLicenseStatus(f: LicenseFacts): LicenseStatus {
  const now = f.now ?? new Date();
  if (f.revoked) return "REVOKED";
  if (f.requestStatus === "REJECTED" || f.requestStatus === "WITHDRAWN") return "REJECTED";
  if (f.activatedAt) return f.endDate && f.endDate < now ? "EXPIRED" : "ACTIVE";
  if (f.requestStatus !== "ACCEPTED") return "AWAITING_CREATOR_PERMISSION";
  if (f.checks.some((c) => c.status === "REJECTED")) return "REJECTED";
  if (!rightsCleared(f.checks)) return "AWAITING_VERIFICATION";
  return "READY_FOR_ACTIVATION";
}

/**
 * Automatic (rule-based, not legal) suggestions of which checks need attention for a media item.
 * They are review prompts only and never mark anything as verified.
 */
export function suggestRightsChecks(media: { type: string; description: string | null; tags: string[] }): RightsCategory[] {
  const text = `${media.description ?? ""} ${media.tags.join(" ")}`.toLowerCase();
  const out = new Set<RightsCategory>(["COPYRIGHT", "EVENT_RESTRICTIONS"]);
  if (media.type === "VIDEO" || media.type === "AUDIO") out.add("MUSIC");
  if (/scen|concert|artist|trup|dj|spectacol|perform/.test(text) || media.type === "VIDEO") out.add("PERFORMER");
  if (/public|mulțime|multime|oameni|persoan|crowd|fan|portret/.test(text) || media.type !== "AUDIO") out.add("IMAGE_PRIVACY");
  if (/logo|brand|produs|sponsor/.test(text)) out.add("THIRD_PARTY");
  return [...out];
}
