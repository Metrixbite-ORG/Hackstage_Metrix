"use client";
import { useState, useTransition } from "react";
import { AlertTriangle, CalendarCheck, CalendarX, Check, MessageCircleQuestion } from "lucide-react";
import { toast } from "sonner";
import { fmt, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Field, Input, Textarea } from "@/components/ui/input";
import { AIBox, AIButton } from "@/components/ai/ai-assist";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { talentFitCheck } from "./fit-check-actions";

type Result = {
  source: "ai" | "fallback";
  reason?: string;
  score: number;
  reasons: string[];
  cautions: string[];
  availability: "unavailable" | "booked" | null;
  service: { id: string; title: string; priceMinor: number | null; currency: string } | null;
  summary: string;
  questions: string[];
};

/** Client-side "Se potrivește pentru evenimentul meu?" card on the public profile. Read-only: it never contacts the artist. */
export function FitCheck({ talentProfileId, name }: { talentProfileId: string; name: string }) {
  const [text, setText] = useState("");
  const [date, setDate] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();

  function run() {
    start(async () => {
      const res = await talentFitCheck({ talentProfileId, text, date });
      if (!res.ok) {
        toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
        return;
      }
      setResult(res.data);
    });
  }

  const tone = result ? (result.score >= 70 ? "text-success-600 bg-success-50" : result.score >= 45 ? "text-warning-600 bg-warning-50" : "text-ink-soft bg-muted") : "";

  return (
    <AIBox title={t.fitCheck.title}>
      <p className="text-sm text-ink-soft">{fmt(t.fitCheck.body, { name })}</p>
      <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1500} placeholder={t.fitCheck.placeholder} aria-label={t.fitCheck.title} className="bg-surface" />
      <Field label={t.fitCheck.date} htmlFor="fit-date">
        <Input id="fit-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-surface" />
      </Field>
      <AIButton pending={pending} disabled={text.trim().length < 10} onClick={run}>
        {t.fitCheck.cta}
      </AIButton>
      {result && (
        <div className="space-y-3 rounded-xl border border-line bg-surface p-3 text-sm">
          <div className="flex items-center gap-2">
            <span className={cn("rounded-full px-2.5 py-1 text-sm font-extrabold", tone)}>{result.score}%</span>
            <span className="text-xs text-ink-muted">{t.fitCheck.estimated}</span>
          </div>
          <p className="text-ink-soft">{result.summary}</p>
          {result.reasons.length > 0 && (
            <ul className="space-y-1">
              {result.reasons.map((r) => (
                <li key={r} className="flex gap-1.5 text-xs text-ink-soft">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-success-600" /> {r}
                </li>
              ))}
            </ul>
          )}
          {result.cautions.length > 0 && (
            <ul className="space-y-1">
              {result.cautions.map((c) => (
                <li key={c} className="flex gap-1.5 text-xs text-warning-600">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {c}
                </li>
              ))}
            </ul>
          )}
          {date && (
            <p className={cn("flex items-center gap-1.5 text-xs font-semibold", result.availability ? "text-coral-500" : "text-success-600")}>
              {result.availability ? <CalendarX className="size-4" /> : <CalendarCheck className="size-4" />}
              {result.availability === "unavailable" ? t.fitCheck.unavailable : result.availability === "booked" ? t.fitCheck.booked : t.fitCheck.free}
            </p>
          )}
          {result.service && (
            <p className="text-xs text-ink-soft">
              <span className="font-semibold">{t.fitCheck.service}:</span> {result.service.title}
              {result.service.priceMinor != null ? ` · ${t.fitCheck.from} ${formatMoney(result.service.priceMinor, result.service.currency)}` : ""}
            </p>
          )}
          {result.questions.length > 0 && (
            <div>
              <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-ink-soft">
                <MessageCircleQuestion className="size-3.5" /> {t.fitCheck.questions}
              </p>
              <ul className="list-disc space-y-0.5 pl-5 text-xs text-ink-muted">
                {result.questions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          )}
          <AISourceNotice source={result.source} reason={result.reason} />
        </div>
      )}
    </AIBox>
  );
}
