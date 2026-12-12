"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AssistantItem, AssistantLink } from "@/server/ai/assistant";
import { AISourceNotice } from "./ai-source-notice";
import { askAssistantAction } from "./assistant-actions";

type Answer = { question: string; reply: string; items: AssistantItem[]; links: AssistantLink[]; source: "ai" | "fallback"; reason?: string };

/** Floating, unobtrusive assistant available on all authenticated pages. */
export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [pending, start] = useTransition();

  function ask(q = text) {
    if (q.trim().length < 3) return;
    start(async () => {
      const res = await askAssistantAction(q);
      if (!res.ok) {
        toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
        return;
      }
      setAnswers((a) => [{ question: q, ...res.data }, ...a].slice(0, 5));
      setText("");
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={t.assistant.open}
        className="fixed right-4 bottom-20 z-40 lg:right-5 lg:bottom-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-ink px-4 py-3 text-sm font-bold text-white shadow-lift transition-transform hover:scale-[1.03]"
      >
        {open ? <X className="size-4" /> : <Sparkles className="size-4 text-brand-300" />}
        <span className="hidden sm:inline">{t.assistant.open}</span>
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={t.assistant.title}
          className="fixed right-4 bottom-36 z-40 flex max-h-[70vh] lg:bottom-20 w-[calc(100%-2rem)] max-w-md flex-col overflow-hidden rounded-card border border-line bg-surface shadow-lift"
        >
          <div className="bg-night p-4 text-white">
            <p className="flex items-center gap-2 font-bold">
              <Sparkles className="size-4 text-brand-300" /> {t.assistant.title}
            </p>
            <p className="mt-0.5 text-xs text-white/70">{t.assistant.subtitle}</p>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {answers.length === 0 && (
              <div className="flex flex-col gap-2">
                {t.assistant.suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => ask(s)}
                    className="cursor-pointer rounded-xl border border-line px-3 py-2 text-left text-sm text-ink-soft hover:border-brand-300 hover:bg-brand-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            {answers.map((a, i) => (
              <div key={i} className="space-y-2">
                <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand-600 px-3 py-2 text-sm text-white">{a.question}</p>
                <div className="space-y-2 rounded-2xl rounded-bl-sm bg-muted p-3 text-sm">
                  <p className="text-ink">{a.reply}</p>
                  {a.items.length > 0 && (
                    <ul className="space-y-1.5">
                      {a.items.map((it) => (
                        <li key={it.href}>
                          <Link href={it.href} onClick={() => setOpen(false)} className="flex items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2 hover:bg-brand-50">
                            <span className="min-w-0">
                              <span className="block truncate font-semibold">{it.title}</span>
                              {it.subtitle && <span className="block truncate text-xs text-ink-muted">{it.subtitle}</span>}
                            </span>
                            {it.score != null && <span className="shrink-0 text-xs font-bold text-brand-700">{it.score}%</span>}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {a.links.map((l) => (
                      <Link
                        key={l.href}
                        href={l.href}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                      >
                        {l.label} <ArrowRight className="size-3" />
                      </Link>
                    ))}
                  </div>
                </div>
                {i === 0 && <AISourceNotice source={a.source} reason={a.reason} />}
              </div>
            ))}
          </div>
          <form
            className="flex gap-2 border-t border-line p-3"
            onSubmit={(e) => {
              e.preventDefault();
              ask();
            }}
          >
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.assistant.placeholder} aria-label={t.assistant.placeholder} maxLength={1500} />
            <Button type="submit" disabled={pending || text.trim().length < 3} className={cn(pending && "opacity-70")}>
              {pending ? <Loader2 className="animate-spin" /> : t.assistant.ask}
            </Button>
          </form>
          <p className="px-3 pb-3 text-[11px] text-ink-faint">{t.assistant.disclaimer}</p>
        </div>
      )}
    </>
  );
}
