import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { FeedPage } from "@/features/feed/feed-page";
import type { FeedTab } from "@/server/services/content-queries";

/** „Postări”: the content feed for every individual (fans and artists alike). Descoperă is the default start page. */
export default async function PostsFeedPage({ searchParams }: { searchParams: Promise<{ tab?: string; welcome?: string }> }) {
  const user = await requireUser("/app/posts");
  if (!user.settings?.onboardingCompleted) redirect("/app/onboarding");
  const sp = await searchParams;
  const tab: FeedTab = sp.tab === "following" || sp.tab === "recent" ? sp.tab : "for-you";
  return <FeedPage user={user} tab={tab} showWelcome={sp.welcome === "1"} />;
}
