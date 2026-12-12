import "server-only";
import { db } from "@/lib/db";

/** Persists an in-app notification. A dedupeKey prevents duplicates for repeated events. */
export async function notify(
  userId: string,
  n: { type: string; title: string; body?: string; link?: string; dedupeKey?: string },
) {
  try {
    if (n.dedupeKey) {
      await db.notification.upsert({
        where: { dedupeKey: n.dedupeKey },
        update: {},
        create: { userId, ...n },
      });
    } else {
      await db.notification.create({ data: { userId, ...n } });
    }
  } catch (err) {
    // Notifications must never break the business operation that triggered them.
    console.error("[notify] failed", err);
  }
}
