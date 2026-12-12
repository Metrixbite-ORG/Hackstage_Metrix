"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { splitList } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { AIButton } from "@/components/ai/ai-assist";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/primitives";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { aiCampaignDraft, createCampaignAction } from "./actions";

type Form = {
  name: string;
  objective: string;
  description: string;
  scenes: string;
  images: boolean;
  videos: boolean;
  platforms: string;
  paidAdvertising: boolean;
  duration: string;
  territory: string;
  budget: string;
  deadline: string;
  eventId: string;
};

export function CampaignCreator({ organizationId, events }: { organizationId: string; events: { id: string; name: string }[] }) {
  const router = useRouter();
  const [brief, setBrief] = useState("");
  const [source, setSource] = useState<{ source: "ai" | "fallback"; reason?: string } | null>(null);
  const [f, setF] = useState<Form>({
    name: "",
    objective: "",
    description: "",
    scenes: "",
    images: true,
    videos: false,
    platforms: "",
    paidAdvertising: false,
    duration: "",
    territory: "",
    budget: "",
    deadline: "",
    eventId: events[0]?.id ?? "",
  });
  const [aiPending, startAI] = useTransition();
  const [pending, start] = useTransition();
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  return (
    <div className="space-y-6">
      <Card className="border-brand-200 bg-gradient-to-br from-brand-50 to-surface p-6">
        <p className="flex items-center gap-2 font-extrabold text-brand-700">
          <Sparkles className="size-5" /> {t.campaigns.aiBuilder}
        </p>
        <p className="mt-1 text-sm text-ink-muted">{t.campaigns.aiHint}</p>
        <Textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={3} placeholder={t.campaigns.aiPlaceholder} className="mt-4 bg-surface" aria-label={t.campaigns.aiBuilder} />
        <AIButton
          className="mt-3"
          pending={aiPending}
          disabled={brief.trim().length < 15}
          onClick={() =>
            startAI(async () => {
              const res = await aiCampaignDraft(organizationId, brief);
              if (!res.ok) {
                toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
                return;
              }
              const d = res.data.data;
              setSource({ source: res.data.source, reason: res.data.reason });
              setF((p) => ({
                ...p,
                name: d.name,
                objective: d.objective,
                description: d.description,
                scenes: d.requiredScenes.join(", "),
                images: d.mediaTypes.includes("IMAGE") || !d.mediaTypes.length,
                videos: d.mediaTypes.includes("VIDEO"),
                platforms: d.platforms.join(", "),
                paidAdvertising: d.paidAdvertising,
                duration: d.usageDurationMonths ? String(d.usageDurationMonths) : "",
                territory: d.territory ?? "",
              }));
            })
          }
        >
          {t.ai.generate}
        </AIButton>
        {source && (
          <div className="mt-3">
            <AISourceNotice source={source.source} reason={source.reason} />
          </div>
        )}
      </Card>

      <Card className="space-y-4 p-6">
        <Field label={t.campaigns.name} htmlFor="c-name">
          <Input id="c-name" value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={120} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.campaigns.objective} htmlFor="c-obj">
            <Input id="c-obj" value={f.objective} onChange={(e) => set("objective", e.target.value)} maxLength={200} />
          </Field>
          {events.length > 0 && (
            <Field label={t.campaigns.event} htmlFor="c-event">
              <Select id="c-event" value={f.eventId} onChange={(e) => set("eventId", e.target.value)}>
                <option value="">{t.campaigns.noEvent}</option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>
        <Field label={t.campaigns.description} htmlFor="c-desc">
          <Textarea id="c-desc" value={f.description} onChange={(e) => set("description", e.target.value)} rows={4} maxLength={1500} />
        </Field>
        <Field label={t.campaigns.scenes} htmlFor="c-scenes">
          <Input id="c-scenes" value={f.scenes} onChange={(e) => set("scenes", e.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-6">
          <Checkbox checked={f.images} onChange={(e) => set("images", e.target.checked)} label={t.campaigns.image} />
          <Checkbox checked={f.videos} onChange={(e) => set("videos", e.target.checked)} label={t.campaigns.video} />
          <Checkbox checked={f.paidAdvertising} onChange={(e) => set("paidAdvertising", e.target.checked)} label={t.campaigns.paidAds} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t.campaigns.platforms} htmlFor="c-platforms">
            <Input id="c-platforms" value={f.platforms} onChange={(e) => set("platforms", e.target.value)} />
          </Field>
          <Field label={t.campaigns.duration} htmlFor="c-duration">
            <Input id="c-duration" type="number" min={1} max={60} value={f.duration} onChange={(e) => set("duration", e.target.value)} />
          </Field>
          <Field label={t.campaigns.territory} htmlFor="c-territory">
            <Input id="c-territory" value={f.territory} onChange={(e) => set("territory", e.target.value)} />
          </Field>
          <Field label={t.campaigns.budget} htmlFor="c-budget">
            <Input id="c-budget" type="number" min={0} step="any" value={f.budget} onChange={(e) => set("budget", e.target.value)} />
          </Field>
          <Field label={t.campaigns.deadline} htmlFor="c-deadline">
            <Input id="c-deadline" type="date" value={f.deadline} onChange={(e) => set("deadline", e.target.value)} />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button
            disabled={pending || f.name.trim().length < 3}
            onClick={() =>
              start(async () => {
                const res = await createCampaignAction({
                  organizationId,
                  name: f.name,
                  objective: f.objective,
                  description: f.description,
                  requiredScenes: splitList(f.scenes, 8),
                  mediaTypes: [...(f.images ? (["IMAGE"] as const) : []), ...(f.videos ? (["VIDEO"] as const) : [])],
                  platforms: splitList(f.platforms, 6),
                  paidAdvertising: f.paidAdvertising,
                  usageDurationMonths: f.duration ? Number(f.duration) : null,
                  territory: f.territory || null,
                  eventId: f.eventId,
                  budgetRon: f.budget ? Number(f.budget) : null,
                  deadline: f.deadline,
                  brief,
                });
                if (!res.ok) {
                  toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
                  return;
                }
                toast.success(res.message);
                router.push(`/app/organizations/${organizationId}/campaigns/${res.data.id}`);
              })
            }
          >
            {pending ? t.common.saving : t.campaigns.create}
          </Button>
        </div>
      </Card>
    </div>
  );
}
