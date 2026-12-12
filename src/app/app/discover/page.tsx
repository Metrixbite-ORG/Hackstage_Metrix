import { requireUser } from "@/lib/auth/session";
import { TalentDiscovery, type DiscoverySearchParams } from "@/features/talent/talent-discovery";

/** In-workspace discovery: same search as the public page, without leaving the sidebar. */
export default async function WorkspaceDiscoverPage({ searchParams }: { searchParams: Promise<DiscoverySearchParams> }) {
  await requireUser("/app/discover");
  return <TalentDiscovery sp={await searchParams} basePath="/app/discover" className="" />;
}
