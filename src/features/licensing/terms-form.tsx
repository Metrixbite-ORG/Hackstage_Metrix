"use client";
import { useState } from "react";
import { t } from "@/lib/i18n";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/input";
import type { TermsFormInput } from "./actions";

export type TermsDefaults = Partial<TermsFormInput>;

function inDays(n: number) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
}

/** Controlled license terms form, used for initial requests and counter-proposals. */
export function useTermsForm(defaults: TermsDefaults = {}) {
  const [v, setV] = useState<TermsFormInput>({
    intendedUsage: defaults.intendedUsage ?? "",
    platforms: defaults.platforms ?? "Instagram, TikTok",
    paidAdvertising: defaults.paidAdvertising ?? false,
    territory: defaults.territory ?? "România",
    startDate: defaults.startDate ?? inDays(1),
    endDate: defaults.endDate ?? inDays(180),
    editingAllowed: defaults.editingAllowed ?? true,
    attribution: defaults.attribution ?? "",
    compensationRon: defaults.compensationRon ?? 0,
    additionalTerms: defaults.additionalTerms ?? "",
  });
  const set = <K extends keyof TermsFormInput>(k: K, val: TermsFormInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const fields = (
    <div className="flex flex-col gap-4">
      <Field label={t.licensing.usage} htmlFor="t-usage">
        <Textarea id="t-usage" value={v.intendedUsage} onChange={(e) => set("intendedUsage", e.target.value)} rows={2} maxLength={500} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.licensing.platforms} htmlFor="t-platforms">
          <Input id="t-platforms" value={v.platforms} onChange={(e) => set("platforms", e.target.value)} />
        </Field>
        <Field label={t.licensing.territory} htmlFor="t-territory">
          <Input id="t-territory" value={v.territory} onChange={(e) => set("territory", e.target.value)} />
        </Field>
        <Field label={t.licensing.start} htmlFor="t-start">
          <Input id="t-start" type="date" value={v.startDate} onChange={(e) => set("startDate", e.target.value)} />
        </Field>
        <Field label={t.licensing.end} htmlFor="t-end">
          <Input id="t-end" type="date" value={v.endDate} onChange={(e) => set("endDate", e.target.value)} />
        </Field>
        <Field label={t.licensing.compensation} htmlFor="t-comp">
          <Input id="t-comp" type="number" min={0} step="any" value={String(v.compensationRon)} onChange={(e) => set("compensationRon", e.target.value === "" ? 0 : Number(e.target.value))} />
        </Field>
        <Field label={t.licensing.attribution} htmlFor="t-attr">
          <Input id="t-attr" value={v.attribution} onChange={(e) => set("attribution", e.target.value)} maxLength={200} />
        </Field>
      </div>
      <Checkbox checked={v.paidAdvertising} onChange={(e) => set("paidAdvertising", e.target.checked)} label={t.licensing.paidAds} />
      <Checkbox checked={v.editingAllowed} onChange={(e) => set("editingAllowed", e.target.checked)} label={t.licensing.editing} />
      <Field label={t.licensing.terms} htmlFor="t-extra">
        <Textarea id="t-extra" value={v.additionalTerms} onChange={(e) => set("additionalTerms", e.target.value)} rows={2} maxLength={1500} />
      </Field>
    </div>
  );
  return { values: v, fields };
}
