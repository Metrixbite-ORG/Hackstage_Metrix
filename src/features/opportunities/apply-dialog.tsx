"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { AIButton } from "@/components/ai/ai-assist";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlays";
import { aiApplicationMessage } from "@/features/ai/actions";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { applyAction } from "./actions";

export function ApplyDialog({ opportunityId, images }: { opportunityId: string; images: { id: string; url: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [media, setMedia] = useState<string[]>([]);
  const [source, setSource] = useState<{ source: "ai" | "fallback"; reason?: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const [drafting, startDraft] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg">
          <Send /> {t.opportunities.applyTitle}
        </Button>
      </DialogTrigger>
      <DialogContent title={t.opportunities.applyTitle} className="max-w-xl">
        <form
          className="flex flex-col gap-4"
          action={(form) =>
            start(async () => {
              const res = await applyAction({
                opportunityId,
                message,
                proposedPrice: String(form.get("proposedPrice") ?? ""),
                notes: String(form.get("notes") ?? ""),
                mediaIds: media,
              });
              if (!res.ok) {
                setErrors(res.fieldErrors ?? {});
                toast.error(res.error);
                return;
              }
              toast.success(res.message);
              setOpen(false);
              router.refresh();
            })
          }
        >
          <Field label={t.opportunities.applyMessage} htmlFor="message" error={errors.message}>
            <Textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} rows={6} maxLength={3000} required />
          </Field>
          <div className="flex flex-col gap-2">
            <AIButton
              size="sm"
              className="self-start"
              pending={drafting}
              onClick={() =>
                startDraft(async () => {
                  const res = await aiApplicationMessage(opportunityId);
                  if (!res.ok) {
                    toast.error(res.error);
                    return;
                  }
                  setMessage(res.data.data.message);
                  setSource({ source: res.data.source, reason: res.data.reason });
                })
              }
            >
              {t.opportunities.aiDraftMessage}
            </AIButton>
            {source && <AISourceNotice source={source.source} reason={source.reason} />}
          </div>
          {images.length > 0 && (
            <Field label={t.opportunities.applyPortfolio}>
              <div className="flex gap-2 overflow-x-auto p-1">
                {images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    aria-pressed={media.includes(img.id)}
                    onClick={() => setMedia((m) => (m.includes(img.id) ? m.filter((x) => x !== img.id) : [...m, img.id].slice(0, 6)))}
                    className={`size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-2 ring-offset-2 ${media.includes(img.id) ? "ring-brand-500" : "ring-transparent"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.opportunities.applyPrice} htmlFor="proposedPrice" error={errors.proposedPrice}>
              <Input id="proposedPrice" name="proposedPrice" type="number" min={1} step="any" />
            </Field>
            <Field label={t.opportunities.applyNotes} htmlFor="notes">
              <Input id="notes" name="notes" maxLength={1000} />
            </Field>
          </div>
          <Button type="submit" disabled={pending || message.trim().length < 20}>
            {pending ? t.common.loading : t.opportunities.applySubmit}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
