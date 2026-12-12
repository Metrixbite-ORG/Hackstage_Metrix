import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { START_PATH } from "@/config/navigation";

/** `/app` is the signed-in entry point: new users finish onboarding, everyone else starts on Descoperă. */
export default async function AppEntryPage() {
  const user = await requireUser("/app");
  if (!user.settings?.onboardingCompleted) redirect("/app/onboarding");
  redirect(START_PATH);
}
