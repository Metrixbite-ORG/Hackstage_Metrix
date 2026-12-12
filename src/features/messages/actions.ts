"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { getOrCreateConversation, sendMessage } from "@/server/services/messaging";

/** Opens (or reuses) a conversation and navigates to it. Never sends anything by itself. */
export async function startConversation(otherUserId: string, bookingId?: string): Promise<ActionResult> {
  const res = await runAction(async () => {
    const user = await requireUser();
    const conv = await getOrCreateConversation(user.id, z.string().min(1).parse(otherUserId), { bookingId: bookingId || null });
    return ok({ id: conv.id });
  });
  if (res.ok) redirect(`/app/messages/${res.data.id}`);
  return res;
}

export async function sendMessageAction(conversationId: string, body: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const text = z.string().trim().min(1, t.validation.required).max(4000, t.validation.maxLength).parse(body);
    await sendMessage(user.id, z.string().min(1).parse(conversationId), text);
    revalidatePath(`/app/messages/${conversationId}`);
    return ok(undefined);
  });
}
