"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/safe-redirect";

export async function markNotificationRead(id: string, next: string) {
  const user = await requireUser();
  // Scoped by userId: users can only touch their own notifications.
  await db.notification.updateMany({ where: { id, userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/app", "layout");
  redirect(safeNextPath(next, "/app/notifications"));
}

export async function markAllNotificationsRead() {
  const user = await requireUser();
  await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/app", "layout");
}
