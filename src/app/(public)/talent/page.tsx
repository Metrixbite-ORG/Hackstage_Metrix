import type { Metadata } from "next";
import { t } from "@/lib/i18n";
import { TalentDiscovery, type DiscoverySearchParams } from "@/features/talent/talent-discovery";

export const metadata: Metadata = { title: t.talent.discoverTitle };
export const dynamic = "force-dynamic";

export default async function TalentDiscoveryPage({ searchParams }: { searchParams: Promise<DiscoverySearchParams> }) {
  return <TalentDiscovery sp={await searchParams} basePath="/talent" />;
}
