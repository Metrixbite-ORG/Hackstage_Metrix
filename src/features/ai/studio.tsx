"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Lightbulb, Loader2, Sparkles, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import type { ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Badge, Card } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { AISourceNotice } from "./ai-source-notice";
import { aiBio, aiCareer, aiPortfolioItem, aiPost, aiProfileBuilder, aiService, createServiceFromDraft } from "./actions";
import { applyProfileSuggestions } from "@/features/talent/actions";
import { updateItemDetails } from "@/features/portfolio/actions";
import { createPost } from "@/features/posts/actions";
import type { ServiceDraft } from "@/server/ai/features";

type Src = { source: "ai" | "fallback"; reason?: string };

function useAI<T>() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<(Src & { data: T }) | null>(null);
  function run(fn: () => Promise<ActionResult<Src & { data: T }>>) {
    start(async () => {
      const res = await fn();
      if (!res.ok) {
        toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
        return;
      }
      setResult(res.data);
    });
  }
  return { pending, result, setResult, run };
}

function GenerateButton({ pending, label = t.ai.generate }: { pending: boolean; label?: string }) {
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : <Sparkles />} {pending ? t.ai.generating : label}
    </Button>
  );
}

function List({ title, items, icon = "check" }: { title: string; items: string[]; icon?: "check" | "idea" | "warn" }) {
  if (!items.length) return null;
  const I = icon === "idea" ? Lightbulb : icon === "warn" ? TriangleAlert : CheckCircle2;
  return (
    <div>
      <p className="mb-1.5 text-sm font-bold">{title}</p>
      <ul className="space-y-1">
        {items.map((i) => (
          <li key={i} className="flex gap-2 text-sm text-ink-soft">
            <I className={`mt-0.5 size-4 shrink-0 ${icon === "warn" ? "text-warning-600" : "text-brand-600"}`} /> {i}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProfileBuilderTab() {
  const router = useRouter();
  const ai = useAI<{
    headline: string;
    bio: string;
    categorySlugs: string[];
    genreSlugs: string[];
    skills: string[];
    services: { title: string; description: string }[];
    portfolioIdeas: string[];
    nextSteps: string[];
    missingInfo: string[];
  }>();
  const [names, setNames] = useState<Record<string, string>>({});
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [applying, startApply] = useTransition();
  const r = ai.result;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <p className="text-sm text-ink-muted">{t.studio.profileBuilderHint}</p>
        <form
          className="mt-4 flex flex-col gap-3"
          action={(form) =>
            ai.run(async () => {
              const res = await aiProfileBuilder(String(form.get("description") ?? ""));
              if (res.ok) {
                setNames(Object.fromEntries(res.data.categoryNames.map((c) => [c.slug, c.name])));
                setHeadline(res.data.data.headline);
                setBio(res.data.data.bio);
              }
              return res;
            })
          }
        >
          <Textarea name="description" rows={8} placeholder={t.studio.profileBuilderPlaceholder} maxLength={3000} required />
          <GenerateButton pending={ai.pending} />
        </form>
      </Card>
      {r && (
        <Card className="space-y-4 p-6">
          <AISourceNotice source={r.source} reason={r.reason} />
          <Field label={t.profileEditor.headline} htmlFor="sug-headline">
            <Input id="sug-headline" value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={120} />
          </Field>
          <Field label={t.profileEditor.bio} htmlFor="sug-bio">
            <Textarea id="sug-bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={6} maxLength={1500} />
          </Field>
          {[...r.data.categorySlugs, ...r.data.genreSlugs].length > 0 && (
            <div>
              <p className="mb-1.5 text-sm font-bold">{t.studio.suggestedCategories}</p>
              <div className="flex flex-wrap gap-1.5">
                {[...r.data.categorySlugs, ...r.data.genreSlugs].map((s) => (
                  <Badge key={s} tone="brand">
                    {names[s] ?? s}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          {r.data.skills.length > 0 && (
            <div>
              <p className="mb-1.5 text-sm font-bold">{t.studio.suggestedSkills}</p>
              <div className="flex flex-wrap gap-1.5">
                {r.data.skills.map((s) => (
                  <Badge key={s}>{s}</Badge>
                ))}
              </div>
            </div>
          )}
          <List title={t.studio.suggestedServices} items={r.data.services.map((s) => `${s.title} - ${s.description}`)} icon="idea" />
          <List title={t.studio.portfolioIdeas} items={r.data.portfolioIdeas} icon="idea" />
          <List title={t.studio.nextSteps} items={r.data.nextSteps} />
          <List title={t.ai.missingInfo} items={r.data.missingInfo} icon="warn" />
          <Button
            disabled={applying}
            onClick={() =>
              startApply(async () => {
                const res = await applyProfileSuggestions({
                  headline: headline || undefined,
                  bio: bio || undefined,
                  categorySlugs: [...r.data.categorySlugs, ...r.data.genreSlugs],
                  skillNames: r.data.skills,
                });
                if (res.ok) toast.success(res.message);
                else toast.error(res.error);
                router.refresh();
              })
            }
          >
            <CheckCircle2 /> {t.studio.applyToProfile}
          </Button>
        </Card>
      )}
    </div>
  );
}

function ToneSelect() {
  return (
    <Field label={t.studio.tone} htmlFor="tone">
      <Select id="tone" name="tone" defaultValue="professional">
        {(Object.keys(t.studio.tones) as (keyof typeof t.studio.tones)[]).map((k) => (
          <option key={k} value={k}>
            {t.studio.tones[k]}
          </option>
        ))}
      </Select>
    </Field>
  );
}

function BioTab() {
  const router = useRouter();
  const ai = useAI<{ bio: string }>();
  const [bio, setBio] = useState("");
  const [applying, startApply] = useTransition();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <p className="text-sm text-ink-muted">{t.studio.bioHint}</p>
        <form
          className="mt-4 flex flex-col gap-3"
          action={(form) =>
            ai.run(async () => {
              const res = await aiBio({ tone: String(form.get("tone")), extra: String(form.get("extra") ?? "") });
              if (res.ok) setBio(res.data.data.bio);
              return res;
            })
          }
        >
          <ToneSelect />
          <Field label={t.studio.bioExtra} htmlFor="extra">
            <Textarea id="extra" name="extra" rows={4} maxLength={1500} />
          </Field>
          <GenerateButton pending={ai.pending} />
        </form>
      </Card>
      {ai.result && (
        <Card className="space-y-4 p-6">
          <AISourceNotice source={ai.result.source} reason={ai.result.reason} />
          <Textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={9} aria-label={t.profileEditor.bio} />
          <Button
            disabled={applying || !bio}
            onClick={() =>
              startApply(async () => {
                const res = await applyProfileSuggestions({ bio });
                if (res.ok) toast.success(res.message);
                else toast.error(res.error);
                router.refresh();
              })
            }
          >
            <CheckCircle2 /> {t.studio.applyToProfile}
          </Button>
        </Card>
      )}
    </div>
  );
}

function PostTab({ images }: { images: { id: string; url: string }[] }) {
  const router = useRouter();
  const ai = useAI<{ body: string; hashtags: string[] }>();
  const [body, setBody] = useState("");
  const [media, setMedia] = useState<string[]>([]);
  const [publishing, startPublish] = useTransition();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <p className="text-sm text-ink-muted">{t.studio.postHint}</p>
        <form
          className="mt-4 flex flex-col gap-3"
          action={(form) =>
            ai.run(async () => {
              const res = await aiPost({ topic: String(form.get("topic") ?? ""), tone: String(form.get("tone")) });
              if (res.ok) setBody(`${res.data.data.body}\n\n${res.data.data.hashtags.join(" ")}`.trim());
              return res;
            })
          }
        >
          <Field label={t.studio.postTopic} htmlFor="topic">
            <Textarea id="topic" name="topic" rows={3} placeholder={t.studio.postTopicPlaceholder} maxLength={800} required />
          </Field>
          <ToneSelect />
          <GenerateButton pending={ai.pending} />
        </form>
      </Card>
      {ai.result && (
        <Card className="space-y-4 p-6">
          <AISourceNotice source={ai.result.source} reason={ai.result.reason} />
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={7} aria-label={t.posts.body} />
          {images.length > 0 && (
            <div>
              <p className="mb-1.5 text-sm font-bold">{t.posts.attachMedia}</p>
              <div className="flex gap-2 overflow-x-auto p-1">
                {images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    aria-pressed={media.includes(img.id)}
                    onClick={() => setMedia((m) => (m.includes(img.id) ? m.filter((x) => x !== img.id) : [...m, img.id].slice(0, 4)))}
                    className={`size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-2 ring-offset-2 ${media.includes(img.id) ? "ring-brand-500" : "ring-transparent"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
          <Button
            disabled={publishing || body.length < 3}
            onClick={() =>
              startPublish(async () => {
                const res = await createPost({ body, kind: "ANNOUNCEMENT", mediaIds: media });
                if (res.ok) {
                  toast.success(res.message);
                  router.push("/app/talent/posts");
                } else toast.error(res.error);
              })
            }
          >
            {t.studio.publishPost}
          </Button>
          <p className="text-xs text-ink-muted">{t.posts.rightsNote}</p>
        </Card>
      )}
    </div>
  );
}

function ServiceTab() {
  const router = useRouter();
  const ai = useAI<ServiceDraft>();
  const [draft, setDraft] = useState<ServiceDraft | null>(null);
  const [saving, startSave] = useTransition();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <p className="text-sm text-ink-muted">{t.studio.serviceHint}</p>
        <form
          className="mt-4 flex flex-col gap-3"
          action={(form) =>
            ai.run(async () => {
              const res = await aiService(String(form.get("description") ?? ""));
              if (res.ok) setDraft(res.data.data);
              return res;
            })
          }
        >
          <Textarea name="description" rows={6} placeholder={t.studio.servicePlaceholder} maxLength={2000} required />
          <GenerateButton pending={ai.pending} />
        </form>
      </Card>
      {ai.result && draft && (
        <Card className="space-y-4 p-6">
          <AISourceNotice source={ai.result.source} reason={ai.result.reason} />
          <Field label={t.services.titleLabel} htmlFor="sd-title">
            <Input id="sd-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </Field>
          <Field label={t.services.description} htmlFor="sd-desc">
            <Textarea id="sd-desc" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={5} />
          </Field>
          <Field label={t.services.basePrice} htmlFor="sd-price" hint={draft.basePriceRon == null ? t.common.priceOnRequest : undefined}>
            <Input
              id="sd-price"
              type="number"
              min={1}
              value={draft.basePriceRon ?? ""}
              onChange={(e) => setDraft({ ...draft, basePriceRon: e.target.value ? Number(e.target.value) : null, pricingType: e.target.value ? (draft.pricingType === "CUSTOM_QUOTE" ? "FIXED" : draft.pricingType) : "CUSTOM_QUOTE" })}
            />
          </Field>
          <List title={t.services.deliverablesTitle} items={draft.deliverables} />
          <List title={t.ai.missingInfo} items={draft.missingInfo} icon="warn" />
          <Button
            disabled={saving}
            onClick={() =>
              startSave(async () => {
                const res = await createServiceFromDraft(draft);
                if (res.ok) {
                  toast.success(res.message);
                  router.push(`/app/talent/services/${res.data.id}`);
                } else toast.error(res.error);
              })
            }
          >
            {t.studio.createServiceDraft}
          </Button>
        </Card>
      )}
    </div>
  );
}

function CareerTab() {
  const ai = useAI<{ strengths: string[]; improvements: string[]; nextSteps: string[] }>();
  return (
    <Card className="space-y-4 p-6">
      <p className="text-sm text-ink-muted">{t.studio.careerHint}</p>
      <form action={() => ai.run(() => aiCareer())}>
        <GenerateButton pending={ai.pending} label={t.studio.careerRun} />
      </form>
      {ai.result && (
        <div className="space-y-4">
          <AISourceNotice source={ai.result.source} reason={ai.result.reason} />
          <div className="grid gap-6 md:grid-cols-3">
            <List title={t.studio.strengths} items={ai.result.data.strengths} />
            <List title={t.studio.improvements} items={ai.result.data.improvements} icon="idea" />
            <List title={t.studio.nextSteps} items={ai.result.data.nextSteps} />
          </div>
        </div>
      )}
    </Card>
  );
}

function PortfolioTab({ items }: { items: { id: string; title: string | null; url: string }[] }) {
  const router = useRouter();
  const ai = useAI<{ title: string; description: string; tags: string[] }>();
  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const [draft, setDraft] = useState<{ title: string; description: string; tags: string } | null>(null);
  const [saving, startSave] = useTransition();
  if (!items.length) return <Card className="p-6 text-sm text-ink-muted">{t.portfolio.empty}</Card>;
  const selected = items.find((i) => i.id === itemId);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <p className="text-sm text-ink-muted">{t.studio.portfolioHint}</p>
        <form
          className="mt-4 flex flex-col gap-3"
          action={(form) =>
            ai.run(async () => {
              const res = await aiPortfolioItem({ itemId, context: String(form.get("context") ?? "") });
              if (res.ok) setDraft({ ...res.data.data, tags: res.data.data.tags.join(", ") });
              return res;
            })
          }
        >
          <Field label={t.studio.portfolioPick} htmlFor="item">
            <Select id="item" value={itemId} onChange={(e) => setItemId(e.target.value)}>
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.title || i.id.slice(0, 8)}
                </option>
              ))}
            </Select>
          </Field>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {selected && <img src={selected.url} alt="" className="aspect-video w-full rounded-xl object-cover" />}
          <Field label={t.studio.portfolioContext} htmlFor="context">
            <Textarea id="context" name="context" rows={3} maxLength={1200} />
          </Field>
          <GenerateButton pending={ai.pending} />
        </form>
      </Card>
      {ai.result && draft && (
        <Card className="space-y-4 p-6">
          <AISourceNotice source={ai.result.source} reason={ai.result.reason} />
          <Field label={t.portfolio.titleLabel} htmlFor="pi-title">
            <Input id="pi-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </Field>
          <Field label={t.portfolio.description} htmlFor="pi-desc">
            <Textarea id="pi-desc" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          </Field>
          <Field label={t.portfolio.tags} htmlFor="pi-tags">
            <Input id="pi-tags" value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} />
          </Field>
          <Button
            disabled={saving}
            onClick={() =>
              startSave(async () => {
                const res = await updateItemDetails(itemId, draft);
                if (res.ok) toast.success(t.studio.applied);
                else toast.error(res.error);
                router.refresh();
              })
            }
          >
            <CheckCircle2 /> {t.studio.applyToItem}
          </Button>
        </Card>
      )}
    </div>
  );
}

export function AIStudio({ images, items }: { images: { id: string; url: string }[]; items: { id: string; title: string | null; url: string }[] }) {
  return (
    <Tabs defaultValue="profile">
      <TabsList>
        <TabsTrigger value="profile">{t.studio.profileBuilder}</TabsTrigger>
        <TabsTrigger value="bio">{t.studio.bio}</TabsTrigger>
        <TabsTrigger value="post">{t.studio.post}</TabsTrigger>
        <TabsTrigger value="service">{t.studio.service}</TabsTrigger>
        <TabsTrigger value="portfolio">{t.studio.portfolio}</TabsTrigger>
        <TabsTrigger value="career">{t.studio.career}</TabsTrigger>
      </TabsList>
      <TabsContent value="profile" className="mt-6">
        <ProfileBuilderTab />
      </TabsContent>
      <TabsContent value="bio" className="mt-6">
        <BioTab />
      </TabsContent>
      <TabsContent value="post" className="mt-6">
        <PostTab images={images} />
      </TabsContent>
      <TabsContent value="service" className="mt-6">
        <ServiceTab />
      </TabsContent>
      <TabsContent value="portfolio" className="mt-6">
        <PortfolioTab items={items} />
      </TabsContent>
      <TabsContent value="career" className="mt-6">
        <CareerTab />
      </TabsContent>
    </Tabs>
  );
}
