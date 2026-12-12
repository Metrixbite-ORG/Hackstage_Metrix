"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileSignature } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlays";
import { Notice } from "@/components/shared";
import { sendLicenseRequestAction } from "./actions";
import { useTermsForm, type TermsDefaults } from "./terms-form";

export function LicenseRequestDialog({ campaignId, submissionId, defaults }: { campaignId: string; submissionId: string; defaults?: TermsDefaults }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const { values, fields } = useTermsForm(defaults);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <FileSignature /> {t.licensing.request}
        </Button>
      </DialogTrigger>
      <DialogContent title={t.licensing.requestTitle} className="max-w-2xl">
        <div className="space-y-4">
          {fields}
          <Notice tone="neutral">{t.licensing.rightsHint}</Notice>
          <Button
            className="w-full"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await sendLicenseRequestAction(campaignId, submissionId, values);
                if (!res.ok) {
                  toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
                  return;
                }
                toast.success(res.message);
                setOpen(false);
                router.refresh();
              })
            }
          >
            {pending ? t.common.loading : t.licensing.send}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
