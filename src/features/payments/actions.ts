"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { runAction, ok, type ActionResult } from "@/lib/actions";
import { t } from "@/lib/i18n";
import { payBookingDemo } from "@/server/services/payments";

export async function payDemoAction(bookingId: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    await payBookingDemo(user.id, z.string().min(1).parse(bookingId));
    revalidatePath("/app", "layout");
    return ok(undefined, t.payments.succeeded);
  });
}
