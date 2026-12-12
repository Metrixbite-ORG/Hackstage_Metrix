"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { labels, t } from "@/lib/i18n";
import type { RightsCategory } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, Card } from "@/components/ui/primitives";
import { MediaImage, Notice } from "@/components/shared";
import { searchCampaignContent, toggleCandidateAction } from "./actions";
import { LicenseRequestDialog } from "./license-request-dialog";
import type { TermsDefaults } from "./terms-form";

type Result = {
  submissionId: string;
  url: string;
  type: string;
  description: string | null;
  eventName: string;
  contributor: string;
  openToLicensing: boolean;
  score: number;
  flags: RightsCategory[];
};

export function ContentFinder({
  campaignId,
  candidateIds,
  requestedIds,
  defaults,
}: {
  campaignId: string;
  candidateIds: string[];
  requestedIds: string[];
  defaults: TermsDefaults;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [saved, setSaved] = useState<string[]>(candidateIds);
  const [pending, start] = useTransition();

  return (
    <Card className="space-y-4 p-6">
      <p className="text-lg font-bold">{t.campaigns.finder}</p>
      <Notice tone="neutral">{t.campaigns.finderHint}</Notice>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const res = await searchCampaignContent(campaignId, query);
            if (!res.ok) {
              toast.error(res.error);
              return;
            }
            setResults(res.data);
          });
        }}
      >
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.campaigns.finderPlaceholder} aria-label={t.campaigns.finder} />
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Search />} {t.campaigns.search}
        </Button>
      </form>
      {results &&
        (results.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((r) => (
              <div key={r.submissionId} className="overflow-hidden rounded-xl border border-line">
                <MediaImage src={r.url} alt={r.description ?? r.eventName} aspect="aspect-[4/3]" />
                <div className="space-y-2 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-brand-700">
                      {t.campaigns.relevance}: {r.score}%
                    </span>
                    <Badge tone="outline">{r.type === "VIDEO" ? t.campaigns.video : t.campaigns.image}</Badge>
                  </div>
                  <p className="line-clamp-2 text-ink-soft">{r.description || r.eventName}</p>
                  <p className="text-ink-faint">
                    {r.contributor} · {r.eventName}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {r.openToLicensing ? <Badge tone="success">{t.content.openToLicensing}</Badge> : <Badge>{t.content.notOpen}</Badge>}
                  </div>
                  <p className="text-[11px] text-ink-muted">
                    {t.campaigns.flags}: {r.flags.map((f) => labels.rightsCategory[f]).join(", ")}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        start(async () => {
                          const res = await toggleCandidateAction(campaignId, r.submissionId);
                          if (res.ok) setSaved((s) => (res.data.saved ? [...s, r.submissionId] : s.filter((x) => x !== r.submissionId)));
                          router.refresh();
                        })
                      }
                    >
                      {saved.includes(r.submissionId) ? <BookmarkCheck className="text-brand-600" /> : <Bookmark />}
                      {saved.includes(r.submissionId) ? t.campaigns.savedCandidate : t.campaigns.saveCandidate}
                    </Button>
                    {r.openToLicensing && !requestedIds.includes(r.submissionId) && (
                      <LicenseRequestDialog campaignId={campaignId} submissionId={r.submissionId} defaults={defaults} />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-ink-muted">{t.campaigns.noResults}</p>
        ))}
    </Card>
  );
}
