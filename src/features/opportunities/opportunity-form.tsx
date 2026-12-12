"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { BudgetType, OpportunityType, WorkMode } from "@/generated/prisma/enums";
import { labels, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AIButton } from "@/components/ai/ai-assist";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Badge, Card } from "@/components/ui/primitives";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { aiOpportunityDrafts } from "@/features/ai/actions";
import type { OpportunityDraft } from "@/server/ai/features";
import { saveOpportunityAction } from "./actions";
import type { OpportunityFormValues } from "./defaults";

type Cat = { id: string; slug: string; name: string; kind: string; parentId: string | null };
type SkillOpt = { id: string; name: string; categoryId: string | null };

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
        active ? "border-brand-500 bg-brand-600 text-white" : "border-line bg-surface text-ink-soft hover:border-brand-300",
      )}
    >
      {active && <Check className="size-3" />}
      {children}
    </button>
  );
}

export function OpportunityEditor({
  id,
  initial,
  publishers,
  events,
  categories,
  skills,
  allowAI,
  initialBrief,
}: {
  initialBrief?: string;
  id: string | null;
  initial: OpportunityFormValues;
  publishers: { id: string; name: string }[];
  events: { id: string; name: string; organizationId: string | null }[];
  categories: Cat[];
  skills: SkillOpt[];
  allowAI: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState<OpportunityFormValues>(initial);
  const [formKey, setFormKey] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const [aiPending, startAI] = useTransition();
  const [ai, setAI] = useState<{ source: "ai" | "fallback"; reason?: string; drafts: OpportunityDraft[]; missingInfo: string[] } | null>(null);

  const top = categories.filter((c) => c.kind === "CATEGORY");
  const [topFilter, setTopFilter] = useState<string>(() => {
    const first = categories.find((c) => initial.categoryIds.includes(c.id));
    return first?.parentId ?? first?.id ?? top[0]?.id ?? "";
  });
  const subs = categories.filter((c) => c.parentId === topFilter);
  const selectedCats = categories.filter((c) => values.categoryIds.includes(c.id));
  const skillOptions = skills.filter((s) => s.categoryId === topFilter || values.skillIds.includes(s.id));

  const set = <K extends keyof OpportunityFormValues>(k: K, v: OpportunityFormValues[K]) => setValues((p) => ({ ...p, [k]: v }));
  const toggleIn = (k: "categoryIds" | "skillIds", v: string) =>
    setValues((p) => ({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] }));

  function applyDraft(d: OpportunityDraft) {
    const catIds = categories.filter((c) => d.categorySlugs.includes(c.slug)).map((c) => c.id);
    const skillIds = skills.filter((s) => d.skills.some((n) => n.toLowerCase() === s.name.toLowerCase())).map((s) => s.id);
    const firstCat = categories.find((c) => catIds.includes(c.id));
    if (firstCat) setTopFilter(firstCat.parentId ?? firstCat.id);
    setValues((p) => ({
      ...p,
      title: d.title,
      description: d.description,
      type: d.type,
      workMode: d.workMode,
      city: d.city ?? "",
      recurrence: d.recurrence ?? "",
      durationText: d.durationText ?? "",
      artistsNeeded: d.artistsNeeded,
      startDate: d.startDate && /^\d{4}-\d{2}-\d{2}$/.test(d.startDate) ? d.startDate : "",
      budgetType: d.budgetType,
      budgetMin: d.budgetMinRon != null ? String(d.budgetMinRon) : "",
      budgetMax: d.budgetMaxRon != null ? String(d.budgetMaxRon) : "",
      requirements: d.requirements ?? "",
      applicationInstructions: d.applicationInstructions ?? "",
      categoryIds: catIds,
      skillIds,
    }));
    setFormKey((k) => k + 1);
    toast.success(t.opportunities.useDraft);
  }

  function submit(status: "DRAFT" | "PUBLISHED") {
    start(async () => {
      const res = await saveOpportunityAction(id, { ...values, status });
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.fieldErrors ? `${t.validation.invalid} ${Object.values(res.fieldErrors)[0]}` : res.error);
        return;
      }
      toast.success(res.message);
      router.push(`/app/opportunities/${res.data.id}/applicants`);
      router.refresh();
    });
  }

  const showAmounts = !["UNPAID", "UNDISCLOSED", "NEGOTIABLE"].includes(values.budgetType) || values.budgetType === "NEGOTIABLE";

  return (
    <div className="space-y-6">
      {allowAI && (
        <Card className="border-brand-200 bg-gradient-to-br from-brand-50 to-surface p-6">
          <p className="flex items-center gap-2 font-extrabold text-brand-700">
            <Sparkles className="size-5" /> {t.opportunities.aiCreatorTitle}
          </p>
          <p className="mt-1 text-sm text-ink-muted">{t.opportunities.aiCreatorHint}</p>
          <form
            className="mt-4 flex flex-col gap-3"
            action={(form) =>
              startAI(async () => {
                const res = await aiOpportunityDrafts(String(form.get("brief") ?? ""));
                if (!res.ok) {
                  toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
                  return;
                }
                setAI({ source: res.data.source, reason: res.data.reason, ...res.data.data });
                if (res.data.data.drafts.length === 1) applyDraft(res.data.data.drafts[0]!);
              })
            }
          >
            <Textarea name="brief" rows={3} defaultValue={initialBrief} placeholder={t.opportunities.aiCreatorPlaceholder} maxLength={3000} required className="bg-surface" />
            <div>
              <AIButton type="submit" pending={aiPending}>
                {t.opportunities.aiCreate}
              </AIButton>
            </div>
          </form>
          {ai && (
            <div className="mt-5 space-y-3">
              <AISourceNotice source={ai.source} reason={ai.reason} />
              {ai.missingInfo.length > 0 && (
                <div className="rounded-xl bg-warning-50 p-3 text-sm text-warning-600">
                  <p className="flex items-center gap-1.5 font-bold">
                    <TriangleAlert className="size-4" /> {t.opportunities.missingFields}
                  </p>
                  <ul className="mt-1 list-inside list-disc">
                    {ai.missingInfo.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}
              {ai.drafts.length > 1 && (
                <div>
                  <p className="mb-2 text-sm font-semibold">{t.opportunities.multipleDetected}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ai.drafts.map((d, i) => (
                      <div key={i} className="rounded-xl border border-line bg-surface p-3">
                        <p className="text-sm font-bold">{d.title}</p>
                        <p className="mt-0.5 text-xs text-ink-muted">{labels.opportunityType[d.type]} · {labels.budgetType[d.budgetType]}</p>
                        <Button size="sm" variant="soft" className="mt-2" onClick={() => applyDraft(d)}>
                          {t.opportunities.useDraft}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      <Card key={formKey} className="space-y-5 p-6">
        {publishers.length > 0 && !id && (
          <Field label={t.opportunities.publisher} htmlFor="organizationId">
            <Select id="organizationId" value={values.organizationId} onChange={(e) => set("organizationId", e.target.value)}>
              <option value="">{t.opportunities.personal}</option>
              {publishers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label={t.opportunities.titleLabel} htmlFor="title" error={errors.title}>
          <Input id="title" value={values.title} onChange={(e) => set("title", e.target.value)} maxLength={140} />
        </Field>
        <Field label={t.opportunities.description} htmlFor="description" error={errors.description}>
          <Textarea id="description" value={values.description} onChange={(e) => set("description", e.target.value)} rows={6} maxLength={5000} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t.opportunities.type} htmlFor="type">
            <Select id="type" value={values.type} onChange={(e) => set("type", e.target.value as OpportunityType)}>
              {Object.values(OpportunityType).map((v) => (
                <option key={v} value={v}>
                  {labels.opportunityType[v]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.opportunities.workMode} htmlFor="workMode">
            <Select id="workMode" value={values.workMode} onChange={(e) => set("workMode", e.target.value as WorkMode)}>
              {Object.values(WorkMode).map((v) => (
                <option key={v} value={v}>
                  {labels.workMode[v]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.opportunities.city} htmlFor="city">
            <Input id="city" value={values.city} onChange={(e) => set("city", e.target.value)} maxLength={80} />
          </Field>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-ink-soft">{t.opportunities.categories}</p>
          <Select value={topFilter} onChange={(e) => setTopFilter(e.target.value)} aria-label={t.opportunities.categories}>
            {top.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <div className="flex flex-wrap gap-2">
            {[...top.filter((c) => c.id === topFilter), ...subs].map((c) => (
              <Chip key={c.id} active={values.categoryIds.includes(c.id)} onClick={() => toggleIn("categoryIds", c.id)}>
                {c.name}
              </Chip>
            ))}
          </div>
          {selectedCats.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedCats.map((c) => (
                <Badge key={c.id} tone="brand">
                  {c.name}
                </Badge>
              ))}
            </div>
          )}
        </div>
        {skillOptions.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink-soft">{t.opportunities.skills}</p>
            <div className="flex flex-wrap gap-2">
              {skillOptions.map((s) => (
                <Chip key={s.id} active={values.skillIds.includes(s.id)} onClick={() => toggleIn("skillIds", s.id)}>
                  {s.name}
                </Chip>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t.opportunities.budgetType} htmlFor="budgetType">
            <Select id="budgetType" value={values.budgetType} onChange={(e) => set("budgetType", e.target.value as BudgetType)}>
              {Object.values(BudgetType).map((v) => (
                <option key={v} value={v}>
                  {labels.budgetType[v]}
                </option>
              ))}
            </Select>
          </Field>
          {showAmounts && (
            <>
              <Field label={values.budgetType === "RANGE" ? t.opportunities.budgetMin : t.services.basePrice} htmlFor="budgetMin" error={errors.budgetMin}>
                <Input id="budgetMin" type="number" min={1} value={values.budgetMin} onChange={(e) => set("budgetMin", e.target.value)} />
              </Field>
              {values.budgetType === "RANGE" && (
                <Field label={t.opportunities.budgetMax} htmlFor="budgetMax" error={errors.budgetMax}>
                  <Input id="budgetMax" type="number" min={1} value={values.budgetMax} onChange={(e) => set("budgetMax", e.target.value)} />
                </Field>
              )}
            </>
          )}
        </div>
        {values.budgetType === "UNPAID" && (
          <p className="rounded-xl bg-warning-50 px-3 py-2 text-sm font-semibold text-warning-600">{t.opportunities.unpaidWarning}</p>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t.opportunities.startDate} htmlFor="startDate">
            <Input id="startDate" type="date" value={values.startDate} onChange={(e) => set("startDate", e.target.value)} />
          </Field>
          <Field label={t.opportunities.endDate} htmlFor="endDate">
            <Input id="endDate" type="date" value={values.endDate} onChange={(e) => set("endDate", e.target.value)} />
          </Field>
          <Field label={t.opportunities.deadline} htmlFor="applicationDeadline">
            <Input id="applicationDeadline" type="date" value={values.applicationDeadline} onChange={(e) => set("applicationDeadline", e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t.opportunities.recurrence} htmlFor="recurrence">
            <Input id="recurrence" value={values.recurrence} onChange={(e) => set("recurrence", e.target.value)} maxLength={120} />
          </Field>
          <Field label={t.opportunities.duration} htmlFor="durationText">
            <Input id="durationText" value={values.durationText} onChange={(e) => set("durationText", e.target.value)} maxLength={120} />
          </Field>
          <Field label={t.opportunities.artistsNeeded} htmlFor="artistsNeeded">
            <Input id="artistsNeeded" type="number" min={1} max={100} value={values.artistsNeeded} onChange={(e) => set("artistsNeeded", Number(e.target.value) || 1)} />
          </Field>
        </div>
        {events.filter((e) => (e.organizationId ?? "") === values.organizationId).length > 0 && (
          <Field label={t.opportunities.event} htmlFor="eventId">
            <Select id="eventId" value={values.eventId} onChange={(e) => set("eventId", e.target.value)}>
              <option value="">{t.opportunities.noEvent}</option>
              {events
                .filter((e) => (e.organizationId ?? "") === values.organizationId)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
            </Select>
          </Field>
        )}
        <Field label={t.opportunities.requirements} htmlFor="requirements">
          <Textarea id="requirements" value={values.requirements} onChange={(e) => set("requirements", e.target.value)} rows={3} maxLength={2000} />
        </Field>
        <Field label={t.opportunities.instructions} htmlFor="applicationInstructions">
          <Textarea id="applicationInstructions" value={values.applicationInstructions} onChange={(e) => set("applicationInstructions", e.target.value)} rows={2} maxLength={1000} />
        </Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" disabled={pending} onClick={() => submit("DRAFT")}>
            {t.opportunities.saveDraft}
          </Button>
          <Button disabled={pending} onClick={() => submit("PUBLISHED")}>
            {pending ? t.common.saving : t.opportunities.saveAndPublish}
          </Button>
        </div>
      </Card>
    </div>
  );
}
