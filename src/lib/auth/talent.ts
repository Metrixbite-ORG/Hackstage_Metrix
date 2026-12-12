import "server-only";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "./session";

/** For talent workspace pages: requires a signed-in user with an activated talent profile. */
export async function requireTalent(path: string) {
  const user = await requireUser(path);
  if (!user.talentProfile) redirect("/app/talent/activate");
  const profile = await db.talentProfile.findUniqueOrThrow({ where: { id: user.talentProfile.id } });
  return { user, profile };
}
