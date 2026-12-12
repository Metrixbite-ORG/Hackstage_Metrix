import { describe, expect, it } from "vitest";
import { actorAllowed, canTransition, computeCommission } from "@/server/services/booking-rules";
import { checkCanApply, publisherCanSet, talentCanWithdraw } from "@/server/services/application-rules";
import { computeLineupTotals, fitToBudget, type CostKind } from "@/server/services/lineup-math";
import { roleAllows } from "@/server/permissions";
import { safeNextPath } from "@/lib/safe-redirect";
import { formatMoney, slugify, toMinor } from "@/lib/format";

describe("booking state machine", () => {
  it("allows the documented happy path", () => {
    expect(canTransition("REQUESTED", "AWAITING_CONFIRMATION")).toBe(true);
    expect(canTransition("AWAITING_CONFIRMATION", "CONFIRMED")).toBe(true);
    expect(canTransition("CONFIRMED", "COMPLETED")).toBe(true);
  });
  it("rejects invalid jumps and terminal-state changes", () => {
    expect(canTransition("REQUESTED", "COMPLETED")).toBe(false);
    expect(canTransition("DECLINED", "CONFIRMED")).toBe(false);
    expect(canTransition("CANCELLED", "REQUESTED")).toBe(false);
  });
  it("prevents a talent from confirming their own offer", () => {
    expect(actorAllowed("talent", "CONFIRMED")).toBe(false);
    expect(actorAllowed("client", "CONFIRMED")).toBe(true);
    expect(actorAllowed("client", "AWAITING_CONFIRMATION")).toBe(false);
    expect(actorAllowed("client", "AWAITING_PAYMENT")).toBe(true);
    expect(actorAllowed("talent", "AWAITING_PAYMENT")).toBe(false);
  });
});

describe("commission", () => {
  it("computes fees in integer minor units", () => {
    expect(computeCommission(150000, 0.1)).toEqual({ grossMinor: 150000, feeMinor: 15000, netMinor: 135000, rate: 0.1 });
    expect(computeCommission(99999, 0.05).feeMinor).toBe(5000);
  });
  it("rejects non-integer or negative amounts and invalid rates", () => {
    expect(() => computeCommission(10.5)).toThrow();
    expect(() => computeCommission(-1)).toThrow();
    expect(() => computeCommission(100, 1.5)).toThrow();
  });
  it("converts and formats RON safely", () => {
    expect(toMinor(19.99)).toBe(1999);
    expect(formatMoney(150000, "RON")).toMatch(/1\.500\s?RON|1\.500\s?lei/);
  });
});

describe("applications", () => {
  const base = { opportunityStatus: "PUBLISHED" as const, deadline: null, isOwnOpportunity: false, existingStatus: null };
  it("allows a first application", () => expect(checkCanApply(base)).toEqual({ ok: true, revive: false }));
  it("prevents duplicate active applications", () => {
    expect(checkCanApply({ ...base, existingStatus: "SUBMITTED" })).toEqual({ ok: false, reason: "duplicate" });
    expect(checkCanApply({ ...base, existingStatus: "REJECTED" })).toEqual({ ok: false, reason: "duplicate" });
  });
  it("revives a withdrawn application instead of duplicating", () => {
    expect(checkCanApply({ ...base, existingStatus: "WITHDRAWN" })).toEqual({ ok: true, revive: true });
  });
  it("blocks closed, expired and own opportunities", () => {
    expect(checkCanApply({ ...base, opportunityStatus: "CLOSED" })).toMatchObject({ ok: false, reason: "closed" });
    expect(checkCanApply({ ...base, deadline: new Date("2020-01-01") })).toMatchObject({ ok: false, reason: "closed" });
    expect(checkCanApply({ ...base, isOwnOpportunity: true })).toMatchObject({ ok: false, reason: "own" });
  });
  it("limits who can change statuses", () => {
    expect(publisherCanSet("SUBMITTED", "SHORTLISTED")).toBe(true);
    expect(publisherCanSet("WITHDRAWN", "ACCEPTED")).toBe(false);
    expect(publisherCanSet("SUBMITTED", "WITHDRAWN")).toBe(false);
    expect(talentCanWithdraw("ACCEPTED")).toBe(false);
    expect(talentCanWithdraw("SHORTLISTED")).toBe(true);
  });
});

describe("lineup math", () => {
  const item = (costKind: CostKind, costMinor: number | null, filled = true) => ({ costKind, costMinor, filled });
  it("sums only known costs and counts unknown/unfilled separately", () => {
    const r = computeLineupTotals([item("STARTING_PRICE", 100000), item("UNKNOWN", null), item("STARTING_PRICE", 50000, false)], 120000);
    expect(r.knownMinor).toBe(100000);
    expect(r.unknownCount).toBe(1);
    expect(r.unfilledCount).toBe(1);
    expect(r.remainingMinor).toBe(20000);
    expect(r.overBudget).toBe(false);
  });
  it("detects over-budget lineups", () => {
    expect(computeLineupTotals([item("STARTING_PRICE", 200000)], 100000).overBudget).toBe(true);
  });
  it("greedily swaps to cheaper alternatives to fit the budget", () => {
    const a = { id: "a", costKind: "STARTING_PRICE" as CostKind, costMinor: 300000 };
    const b = { id: "b", costKind: "STARTING_PRICE" as CostKind, costMinor: 100000 };
    const [p] = fitToBudget([{ selected: a, candidates: [a, b] }], 150000);
    expect(p!.selected).toBe(b);
  });
});

describe("authorization helpers", () => {
  it("maps org roles to permissions", () => {
    expect(roleAllows("OWNER", "manageOpportunities")).toBe(true);
    expect(roleAllows("CAMPAIGN_MANAGER", "manageOpportunities")).toBe(false);
    expect(roleAllows("RECRUITER", "manageApplicants")).toBe(true);
    expect(roleAllows("FINANCE_MANAGER", "manageOrganization")).toBe(false);
  });
  it("only allows same-origin relative redirects", () => {
    expect(safeNextPath("/app/talent")).toBe("/app/talent");
    expect(safeNextPath("//evil.com")).toBe("/app");
    expect(safeNextPath("https://evil.com")).toBe("/app");
    expect(safeNextPath("/\\evil.com")).toBe("/app");
  });
  it("slugifies Romanian text", () => {
    expect(slugify("Ștefan Țăranu & Trupa Mâine")).toBe("stefan-taranu-trupa-maine");
  });
});
