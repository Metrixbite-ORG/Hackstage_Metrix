import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { FeedPage } from "@/features/feed/feed-page";
import type { FeedTab } from "@/server/services/content-queries";

/** Home: the content-first feed for every individual (fans and artists alike). */
export default async function HomePage({ searchParams }: { searchParams: Promise<{ tab?: string; welcome?: string }> }) {
  const user = await requireUser("/app");
  if (!user.settings?.onboardingCompleted) redirect("/app/onboarding");
  const sp = await searchParams;
  const tab: FeedTab = sp.tab === "following" || sp.tab === "recent" ? sp.tab : "for-you";
  return <FeedPage user={user} tab={tab} showWelcome={sp.welcome === "1"} />;
}
