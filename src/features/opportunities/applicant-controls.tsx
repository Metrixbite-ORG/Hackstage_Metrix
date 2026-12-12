"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { labels, t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { setApplicationStatusAction, toggleSavedApplicantAction, withdrawAction } from "./actions";
import type { ActionResult } from "@/lib/actions";

const SETTABLE: ApplicationStatus[] = ["UNDER_REVIEW", "SHORTLISTED", "NEGOTIATION", "ACCEPTED", "REJECTED"];

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      const res = await fn();
      if (res.ok) {
        if (res.message) toast.success(res.message);
      } else toast.error(res.error);
      router.refresh();
    });
  return { pending, run };
}

export function ApplicantControls({ id, status, saved }: { id: string; status: ApplicationStatus; saved: boolean }) {
  const { pending, run } = useRun();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "WITHDRAWN" && (
        <Select
          aria-label={t.applications.changeStatus}
          value=""
          disabled={pending}
          onChange={(e) => e.target.value && run(() => setApplicationStatusAction(id, e.target.value as ApplicationStatus))}
          className="w-52"
        >
          <option value="">{t.applications.changeStatus}…</option>
          {SETTABLE.filter((s) => s !== status).map((s) => (
            <option key={s} value={s}>
              {labels.applicationStatus[s]}
            </option>
          ))}
        </Select>
      )}
      <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => toggleSavedApplicantAction(id))} aria-pressed={saved}>
        {saved ? <BookmarkCheck className="text-brand-600" /> : <Bookmark />} {saved ? t.applications.savedApplicant : t.applications.saveApplicant}
      </Button>
    </div>
  );
}

export function WithdrawButton({ id }: { id: string }) {
  const { pending, run } = useRun();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() => {
        if (confirm(t.applications.withdrawConfirm)) run(() => withdrawAction(id));
      }}
    >
      {t.applications.withdraw}
    </Button>
  );
}
