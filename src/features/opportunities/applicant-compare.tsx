"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, Check, Star } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/format";
import { Badge } from "@/components/ui/primitives";
import { AIBox, AIButton } from "@/components/ai/ai-assist";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { aiCompareApplicants } from "./applicant-ai-actions";

type Result = Awaited<ReturnType<typeof aiCompareApplicants>> extends infer R ? (R extends { ok: true; data: infer D } ? D : never) : never;

/** "Compară aplicanții cu AI": ranked overview + short summary. Decisions stay with the organizer. */
export function ApplicantCompare({ opportunityId }: { opportunityId: string }) {
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();
  function run() {
    start(async () => {
      const res = await aiCompareApplicants(opportunityId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setResult(res.data);
    });
  }
  return (
    <AIBox title={t.applicantCompare.title}>
      <p className="text-sm text-ink-soft">{t.applicantCompare.body}</p>
      <AIButton pending={pending} onClick={run}>
        {result ? t.applicantCompare.again : t.applicantCompare.cta}
      </AIButton>
      {result &&
        (result.ranked.length ? (
          <div className="space-y-3">
            {result.summary && <p className="rounded-xl bg-surface p-3 text-sm text-ink-soft">{result.summary}</p>}
            <ol className="divide-y divide-line rounded-xl border border-line bg-surface">
              {result.ranked.map((r, i) => {
                const pick = result.shortlist.includes(r.applicationId);
                return (
                  <li key={r.applicationId} className="flex flex-col gap-1 p-3 sm:flex-row sm:items-start sm:gap-3">
                    <span className="w-5 text-xs font-bold text-ink-faint">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/talent/${r.slug}`} className="text-sm font-bold hover:text-brand-700">
                          {r.talentName}
                        </Link>
                        <Badge tone="brand">{r.score}%</Badge>
                        {pick && (
                          <Badge tone="success">
                            <Star /> {t.applicantCompare.worthALook}
                          </Badge>
                        )}
                        {r.proposedPriceMinor != null && <span className="text-xs text-ink-muted">{formatMoney(r.proposedPriceMinor)}</span>}
                      </div>
                      <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                        {r.reasons.map((x) => (
                          <li key={x} className="flex items-center gap-1 text-ink-soft">
                            <Check className="size-3 text-success-600" /> {x}
                          </li>
                        ))}
                        {r.cautions.map((x) => (
                          <li key={x} className="flex items-center gap-1 text-warning-600">
                            <AlertTriangle className="size-3" /> {x}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="text-xs text-ink-muted">{t.applicantCompare.humanNote}</p>
            <AISourceNotice source={result.source} reason={result.reason} />
          </div>
        ) : (
          <p className="text-sm text-ink-muted">{t.applicantCompare.empty}</p>
        ))}
    </AIBox>
  );
}
