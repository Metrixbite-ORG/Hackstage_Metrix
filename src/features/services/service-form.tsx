"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PricingType, PublishStatus } from "@/generated/prisma/enums";
import { labels, t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { ImagePicker, type PickerImage } from "@/features/portfolio/image-picker";
import { saveService } from "./actions";
import { AIBox, AIButton } from "@/components/ai/ai-assist";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { aiService } from "@/features/ai/actions";
import type { ServiceFormValues } from "./defaults";

export function ServiceForm({
  id,
  initial,
  categories,
  images,
}: {
  id: string | null;
  initial: ServiceFormValues;
  categories: { id: string; slug: string; name: string; parentName: string | null }[];
  images: PickerImage[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pricing, setPricing] = useState<PricingType>(initial.pricingType);
  const [cover, setCover] = useState<string | null>(null);
  // Contextual AI: turn a free description into a filled form (fields stay editable; nothing is saved).
  const [vals, setVals] = useState<ServiceFormValues>(initial);
  const [formKey, setFormKey] = useState(0);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiText, setAiText] = useState("");
  const [aiResult, setAiResult] = useState<{ source: "ai" | "fallback"; reason?: string; missing: string[] } | null>(null);
  const [aiPending, startAI] = useTransition();

  function runAI() {
    startAI(async () => {
      const res = await aiService(aiText);
      if (!res.ok) {
        toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
        return;
      }
      const d = res.data.data;
      setVals((v) => ({
        ...v,
        title: d.title || v.title,
        description: d.description || v.description,
        basePriceRon: d.basePriceRon ?? v.basePriceRon,
        durationText: d.durationText ?? v.durationText,
        deliverables: d.deliverables.length ? d.deliverables.join("\n") : v.deliverables,
        cancellationTerms: d.cancellationTerms ?? v.cancellationTerms,
        categoryId: categories.find((c) => c.slug === d.categorySlug)?.id ?? v.categoryId,
      }));
      setPricing(d.pricingType);
      setFormKey((k) => k + 1);
      setAiResult({ source: res.data.source, reason: res.data.reason, missing: d.missingInfo });
    });
  }

  function onSubmit(form: FormData) {
    const s = (k: string) => String(form.get(k) ?? "");
    start(async () => {
      const res = await saveService(id, {
        title: s("title"),
        description: s("description"),
        categoryId: s("categoryId") || undefined,
        pricingType: pricing,
        basePriceRon: pricing === "CUSTOM_QUOTE" || !s("basePriceRon") ? null : Number(s("basePriceRon")),
        durationText: s("durationText"),
        deliverables: s("deliverables"),
        locationNote: s("locationNote"),
        remoteAvailable: form.get("remoteAvailable") === "on",
        cancellationTerms: s("cancellationTerms"),
        coverMediaId: cover,
        status: s("status") as PublishStatus,
      });
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      router.push("/app/talent/services");
      router.refresh();
    });
  }

  return (
    <form key={formKey} action={onSubmit} className="flex flex-col gap-4">
      {aiOpen ? (
        <AIBox title={t.services.aiTitle} onClose={() => setAiOpen(false)}>
          <Textarea value={aiText} onChange={(e) => setAiText(e.target.value)} rows={3} placeholder={t.studio.servicePlaceholder} aria-label={t.services.aiTitle} maxLength={2000} className="bg-surface" />
          <AIButton pending={aiPending} disabled={aiText.trim().length < 15} onClick={runAI}>
            {t.profileEditor.aiFill}
          </AIButton>
          {aiResult && (
            <div className="space-y-2">
              <AISourceNotice source={aiResult.source} reason={aiResult.reason} />
              <p className="text-sm font-semibold text-success-600">{t.profileEditor.aiFilled}</p>
              {aiResult.missing.length > 0 && (
                <p className="text-xs text-warning-600">
                  {t.ai.missingInfo}: {aiResult.missing.join(" · ")}
                </p>
              )}
            </div>
          )}
        </AIBox>
      ) : (
        <div className="flex flex-col gap-2 rounded-xl border border-brand-200 bg-gradient-to-r from-brand-50 to-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-soft">{t.services.aiHint}</p>
          <AIButton onClick={() => setAiOpen(true)}>{t.services.aiCta}</AIButton>
        </div>
      )}
      <Field label={t.services.titleLabel} htmlFor="title" error={errors.title}>
        <Input id="title" name="title" defaultValue={vals.title} required maxLength={120} />
      </Field>
      <Field label={t.services.description} htmlFor="description" error={errors.description}>
        <Textarea id="description" name="description" defaultValue={vals.description} rows={5} required maxLength={4000} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.services.category} htmlFor="categoryId">
          <Select id="categoryId" name="categoryId" defaultValue={vals.categoryId}>
            <option value="">-</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.parentName ? `${c.parentName} › ${c.name}` : c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.services.status} htmlFor="status">
          <Select id="status" name="status" defaultValue={vals.status}>
            {(["DRAFT", "PUBLISHED", "ARCHIVED"] as const).map((v) => (
              <option key={v} value={v}>
                {labels.publishStatus[v]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t.services.pricingType} htmlFor="pricingType">
          <Select id="pricingType" value={pricing} onChange={(e) => setPricing(e.target.value as PricingType)}>
            {Object.values(PricingType).map((v) => (
              <option key={v} value={v}>
                {labels.pricingType[v]}
              </option>
            ))}
          </Select>
        </Field>
        {pricing !== "CUSTOM_QUOTE" && (
          <Field label={t.services.basePrice} htmlFor="basePriceRon" error={errors.basePriceRon}>
            <Input id="basePriceRon" name="basePriceRon" type="number" min={1} step="any" defaultValue={vals.basePriceRon ?? ""} required />
          </Field>
        )}
        <Field label={t.services.duration} htmlFor="durationText">
          <Input id="durationText" name="durationText" defaultValue={vals.durationText} maxLength={120} />
        </Field>
      </div>
      <Field label={t.services.deliverables} htmlFor="deliverables">
        <Textarea id="deliverables" name="deliverables" defaultValue={vals.deliverables} rows={4} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.services.locationNote} htmlFor="locationNote">
          <Input id="locationNote" name="locationNote" defaultValue={vals.locationNote} maxLength={200} />
        </Field>
        <Field label={t.services.cancellation} htmlFor="cancellationTerms">
          <Input id="cancellationTerms" name="cancellationTerms" defaultValue={vals.cancellationTerms} maxLength={1000} />
        </Field>
      </div>
      <Checkbox name="remoteAvailable" defaultChecked={initial.remoteAvailable} label={t.services.remote} />
      <Field label={t.profileEditor.cover}>
        <ImagePicker images={images} value={cover} onChange={setCover} current={initial.coverUrl} label={t.profileEditor.cover} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? t.common.saving : t.common.save}
        </Button>
      </div>
    </form>
  );
}
