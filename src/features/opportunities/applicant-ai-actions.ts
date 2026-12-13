"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok } from "@/lib/actions";
import { assertCanManageOpportunity } from "@/server/permissions";
import { compareApplicants } from "@/server/matching/applicant-compare";

/** AI-assisted comparison for the opportunity manager. Read-only: statuses are never changed here. */
export async function aiCompareApplicants(opportunityId: string) {
  return runAction(async () => {
    const user = await requireUser();
    const id = z.string().min(1).parse(opportunityId);
    await assertCanManageOpportunity(user.id, id);
    return ok(await compareApplicants(id, user.id));
  });
}
