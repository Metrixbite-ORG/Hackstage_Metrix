"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { ContentVisibility } from "@/generated/prisma/enums";
import { ensureSubmissionCode, submitEventContent } from "@/server/services/content";

export async function enableContentCollection(eventId: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await ensureSubmissionCode(user.id, z.string().min(1).parse(eventId));
    revalidatePath("/app", "layout");
    return ok(undefined);
  });
}

const submitSchema = z.object({
  code: z.string().min(6).max(40),
  mediaIds: z.array(z.string()).min(1, t.content.needMedia).max(20),
  description: z.string().trim().max(1000).optional().transform((v) => v || null),
  visibility: z.enum(ContentVisibility),
  openToLicensing: z.boolean(),
  declarationsAccepted: z.boolean(),
});

export async function submitContentAction(input: z.input<typeof submitSchema>): Promise<ActionResult<{ count: number }>> {
  return runAction(async () => {
    const user = await requireUser();
    const res = await submitEventContent(user.id, submitSchema.parse(input));
    revalidatePath("/app/content");
    return ok({ count: res.count }, t.content.submitted);
  });
}
