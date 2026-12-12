"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { ContentVisibility } from "@/generated/prisma/enums";
import { fmt, t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Select, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/shared";
import { UploadZone } from "@/features/portfolio/upload-zone";
import { submitContentAction } from "./actions";

export function SubmitContentForm({ code, maxMb }: { code: string; maxMb: number }) {
  const router = useRouter();
  const [mediaIds, setMediaIds] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<ContentVisibility>("EVENT_ORGANIZERS");
  const [licensing, setLicensing] = useState(false);
  const [declared, setDeclared] = useState(false);
  const [description, setDescription] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  if (done) {
    return (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto size-12 text-success-600" />
        <p className="text-lg font-bold">{t.content.submitted}</p>
        <Button onClick={() => router.push("/app/content")}>{t.content.mine}</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <UploadZone maxMb={maxMb} portfolio={false} onUploaded={(ids) => setMediaIds((m) => [...m, ...ids].slice(0, 20))} />
      {mediaIds.length > 0 && <p className="text-sm font-semibold text-success-600">{fmt(t.content.uploadedCount, { count: mediaIds.length })}</p>}
      <Field label={t.content.description} htmlFor="description">
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={1000} />
      </Field>
      <Field label={t.content.visibility} htmlFor="visibility">
        <Select id="visibility" value={visibility} onChange={(e) => setVisibility(e.target.value as ContentVisibility)}>
          {Object.values(ContentVisibility).map((v) => (
            <option key={v} value={v}>
              {t.content.visibilityOptions[v]}
            </option>
          ))}
        </Select>
      </Field>
      <Checkbox checked={licensing} onChange={(e) => setLicensing(e.target.checked)} label={t.content.licensingOptIn} />
      <Checkbox checked={declared} onChange={(e) => setDeclared(e.target.checked)} label={t.content.declaration} />
      <Notice tone="neutral">{t.content.rightsNote}</Notice>
      <Button
        size="lg"
        className="w-full"
        disabled={pending || !mediaIds.length || !declared}
        onClick={() =>
          start(async () => {
            const res = await submitContentAction({ code, mediaIds, description, visibility, openToLicensing: licensing, declarationsAccepted: declared });
            if (!res.ok) {
              toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
              return;
            }
            toast.success(res.message);
            setDone(true);
          })
        }
      >
        {pending ? t.common.loading : t.content.submit}
      </Button>
    </div>
  );
}
