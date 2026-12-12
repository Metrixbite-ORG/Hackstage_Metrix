"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { askAssistant } from "@/server/ai/assistant";

export async function askAssistantAction(text: string) {
  return runAction(async () => {
    const user = await requireUser();
    return ok(await askAssistant(user.id, z.string().trim().min(3, t.ai.tooShort).max(1500).parse(text)));
  });
}
