"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Wallet, XCircle } from "lucide-react";
import { toast } from "sonner";
import type { RightsCategory, RightsCheckStatus } from "@/generated/prisma/enums";
import { labels, t } from "@/lib/i18n";
import type { ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge, Card } from "@/components/ui/primitives";
import { activateLicenseAction, markCompensationPaidAction, respondToTermsAction, updateRightsCheckAction } from "./actions";
import { useTermsForm, type TermsDefaults } from "./terms-form";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      const res = await fn();
      if (res.ok) {
        if (res.message) toast.success(res.message);
      } else toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
      router.refresh();
    });
  return { pending, run };
}

/** Accept / reject / counter-propose the other side's latest terms. */
export function TermsResponse({ requestId, defaults }: { requestId: string; defaults: TermsDefaults }) {
  const { pending, run } = useRun();
  const [counter, setCounter] = useState(false);
  const { values, fields } = useTermsForm(defaults);
  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => run(() => respondToTermsAction(requestId, "accept"))}>
          <CheckCircle2 /> {t.licensing.accept}
        </Button>
        <Button variant="secondary" disabled={pending} onClick={() => setCounter((v) => !v)}>
          {t.licensing.counter}
        </Button>
        <Button variant="ghost" disabled={pending} onClick={() => run(() => respondToTermsAction(requestId, "reject"))}>
          <XCircle /> {t.licensing.reject}
        </Button>
      </div>
      {counter && (
        <div className="space-y-4 rounded-xl border border-line bg-canvas p-4">
          {fields}
          <Button disabled={pending} onClick={() => run(() => respondToTermsAction(requestId, "counter", values))}>
            {t.licensing.sendCounter}
          </Button>
        </div>
      )}
    </Card>
  );
}

const STATUSES: RightsCheckStatus[] = ["NOT_ASSESSED", "REVIEW_REQUIRED", "EVIDENCE_REQUESTED", "UNDER_REVIEW", "VERIFIED", "NOT_APPLICABLE", "REJECTED"];

export function RightsCheckRow({
  requestId,
  category,
  status,
  note,
  evidenceRef,
  reviewer,
  suggested,
  locked,
}: {
  requestId: string;
  category: RightsCategory;
  status: RightsCheckStatus;
  note: string | null;
  evidenceRef: string | null;
  reviewer: string | null;
  suggested: boolean;
  locked: boolean;
}) {
  const { pending, run } = useRun();
  const [s, setS] = useState<RightsCheckStatus>(status);
  const [n, setN] = useState(note ?? "");
  const [e, setE] = useState(evidenceRef ?? "");
  const tone = status === "VERIFIED" || status === "NOT_APPLICABLE" ? "success" : status === "REJECTED" ? "danger" : status === "NOT_ASSESSED" ? "neutral" : "warning";
  return (
    <div className="space-y-2 rounded-xl border border-line p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">{labels.rightsCategory[category]}</p>
        <div className="flex items-center gap-1.5">
          {suggested && <Badge tone="info" title={t.licensing.suggested}>{t.licensing.suggested.split(" (")[0]}</Badge>}
          <Badge tone={tone}>{labels.rightsCheckStatus[status]}</Badge>
        </div>
      </div>
      {reviewer && <p className="text-xs text-ink-muted">{reviewer}{note ? ` · ${note}` : ""}</p>}
      {!locked && (
        <div className="grid gap-2 sm:grid-cols-[180px_1fr_160px_auto]">
          <Select value={s} onChange={(ev) => setS(ev.target.value as RightsCheckStatus)} aria-label={labels.rightsCategory[category]}>
            {STATUSES.map((x) => (
              <option key={x} value={x}>
                {labels.rightsCheckStatus[x]}
              </option>
            ))}
          </Select>
          <Input value={n} onChange={(ev) => setN(ev.target.value)} placeholder={t.licensing.note} aria-label={`${t.licensing.note}: ${labels.rightsCategory[category]}`} maxLength={1000} />
          <Input value={e} onChange={(ev) => setE(ev.target.value)} placeholder={t.licensing.evidence} aria-label={t.licensing.evidence} maxLength={300} />
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => updateRightsCheckAction(requestId, { category, status: s, note: n, evidenceRef: e }))}>
            {t.licensing.updateCheck}
          </Button>
        </div>
      )}
    </div>
  );
}

export function LicenseOrgActions({ requestId, canPay, canActivateNow }: { requestId: string; canPay: boolean; canActivateNow: boolean }) {
  const { pending, run } = useRun();
  return (
    <div className="flex flex-wrap gap-2">
      {canPay && (
        <Button variant="secondary" disabled={pending} onClick={() => run(() => markCompensationPaidAction(requestId))}>
          <Wallet /> {t.licensing.markPaid}
        </Button>
      )}
      <Button disabled={pending} onClick={() => run(() => activateLicenseAction(requestId))} variant={canActivateNow ? "primary" : "secondary"}>
        <CheckCircle2 /> {t.licensing.activate}
      </Button>
    </div>
  );
}
