import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { t } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth/session";
import { FeedPage } from "@/features/feed/feed-page";

export const metadata: Metadata = { title: t.explore.title };
export const dynamic = "force-dynamic";

/** Public, read-only version of the home feed. Signed-in users get their personalized feed. */
export default async function ExplorePage() {
  if (await getCurrentUser()) redirect("/app");
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6">
      <FeedPage user={null} tab="recent" />
    </div>
  );
}
