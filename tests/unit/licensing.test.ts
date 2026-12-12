import { describe, expect, it } from "vitest";
import type { RightsCategory, RightsCheckStatus } from "@/generated/prisma/enums";
import { RIGHTS_CATEGORIES, canActivate, decisionNeedsNote, deriveLicenseStatus, rightsCleared, suggestRightsChecks } from "@/server/services/licensing-rules";

const all = (status: RightsCheckStatus) => RIGHTS_CATEGORIES.map((category) => ({ category, status }));
const future = new Date(Date.now() + 30 * 86400000);
const past = new Date(Date.now() - 86400000);

describe("license activation", () => {
  it("creator acceptance alone never activates a license", () => {
    const f = { requestStatus: "ACCEPTED" as const, checks: all("NOT_ASSESSED"), compensationStatus: "NOT_REQUIRED" as const, activatedAt: null, endDate: future };
    expect(canActivate(f)).toEqual({ ok: false, reasons: ["rights"] });
    expect(deriveLicenseStatus(f)).toBe("AWAITING_VERIFICATION");
  });

  it("requires every rights category to be verified or not applicable", () => {
    const checks: { category: RightsCategory; status: RightsCheckStatus }[] = all("VERIFIED");
    checks[1] = { category: "MUSIC", status: "UNDER_REVIEW" };
    expect(rightsCleared(checks)).toBe(false);
    checks[1] = { category: "MUSIC", status: "NOT_APPLICABLE" };
    expect(rightsCleared(checks)).toBe(true);
  });

  it("blocks activation until agreed compensation is settled", () => {
    const f = { requestStatus: "ACCEPTED" as const, checks: all("VERIFIED"), compensationStatus: "PENDING" as const, activatedAt: null, endDate: future };
    expect(canActivate(f).reasons).toEqual(["compensation"]);
    expect(canActivate({ ...f, compensationStatus: "PAID_SIMULATED" }).ok).toBe(true);
    expect(deriveLicenseStatus({ ...f, compensationStatus: "PAID_SIMULATED" })).toBe("READY_FOR_ACTIVATION");
  });

  it("cannot activate without creator permission, after a rejected check, or after expiry", () => {
    const base = { checks: all("VERIFIED"), compensationStatus: "NOT_REQUIRED" as const, activatedAt: null, endDate: future };
    expect(canActivate({ ...base, requestStatus: "AWAITING_CREATOR" }).reasons).toContain("permission");
    const rejected = all("VERIFIED");
    rejected[0] = { category: "COPYRIGHT", status: "REJECTED" };
    expect(canActivate({ ...base, requestStatus: "ACCEPTED", checks: rejected }).reasons).toContain("rejected");
    expect(canActivate({ ...base, requestStatus: "ACCEPTED", endDate: past }).reasons).toContain("expired");
  });

  it("derives active and expired states from activation and end date", () => {
    const base = { requestStatus: "ACCEPTED" as const, checks: all("VERIFIED"), compensationStatus: "NOT_REQUIRED" as const, activatedAt: new Date() };
    expect(deriveLicenseStatus({ ...base, endDate: future })).toBe("ACTIVE");
    expect(deriveLicenseStatus({ ...base, endDate: past })).toBe("EXPIRED");
    expect(deriveLicenseStatus({ ...base, requestStatus: "REJECTED", activatedAt: null, endDate: future })).toBe("REJECTED");
  });

  it("requires a justification for verification decisions", () => {
    expect(decisionNeedsNote("VERIFIED")).toBe(true);
    expect(decisionNeedsNote("NOT_APPLICABLE")).toBe(true);
    expect(decisionNeedsNote("REJECTED")).toBe(true);
    expect(decisionNeedsNote("UNDER_REVIEW")).toBe(false);
  });

  it("suggests music and performer checks for videos (review prompts only)", () => {
    const s = suggestRightsChecks({ type: "VIDEO", description: "concert pe scena principală", tags: [] });
    expect(s).toEqual(expect.arrayContaining(["MUSIC", "PERFORMER", "COPYRIGHT"]));
  });
});
