"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { runAction, ok } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { NotFoundError } from "@/server/permissions";
import { checkTalentFit } from "@/server/matching/fit-check";

const schema = z.object({
  talentProfileId: z.string().min(1),
  text: z.string().trim().min(10, t.ai.tooShort).max(1500, t.validation.maxLength),
  date: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
});

/** Public "is this artist a fit?" check. Guests get the deterministic version only (no LLM). */
export async function talentFitCheck(input: z.input<typeof schema>) {
  return runAction(async () => {
    const d = schema.parse(input);
    const user = await getCurrentUser();
    const res = await checkTalentFit({ talentProfileId: d.talentProfileId, text: d.text, date: d.date || null, userId: user?.id ?? null });
    if (!res) throw new NotFoundError();
    return ok(res);
  });
}
