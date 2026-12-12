"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { OpportunityStatus } from "@/generated/prisma/enums";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { changeOpportunityStatusAction } from "./actions";

const NEXT: Partial<Record<OpportunityStatus, { to: OpportunityStatus; label: string; variant: "primary" | "secondary" }[]>> = {
  DRAFT: [{ to: "PUBLISHED", label: t.opportunities.actionsPublish, variant: "primary" }],
  PUBLISHED: [
    { to: "PAUSED", label: t.opportunities.actionsPause, variant: "secondary" },
    { to: "CLOSED", label: t.opportunities.actionsClose, variant: "secondary" },
  ],
  PAUSED: [
    { to: "PUBLISHED", label: t.opportunities.actionsReopen, variant: "primary" },
    { to: "CLOSED", label: t.opportunities.actionsClose, variant: "secondary" },
  ],
  CLOSED: [{ to: "PUBLISHED", label: t.opportunities.actionsReopen, variant: "secondary" }],
};

export function OpportunityStatusActions({ id, status }: { id: string; status: OpportunityStatus }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <>
      {(NEXT[status] ?? []).map((a) => (
        <Button
          key={a.to}
          size="sm"
          variant={a.variant}
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await changeOpportunityStatusAction(id, a.to);
              if (res.ok) toast.success(res.message);
              else toast.error(res.error);
              router.refresh();
            })
          }
        >
          {a.label}
        </Button>
      ))}
    </>
  );
}
