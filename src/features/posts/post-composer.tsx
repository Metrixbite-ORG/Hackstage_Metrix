"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PostKind } from "@/generated/prisma/enums";
import { labels, t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/input";
import { Avatar, Card } from "@/components/ui/primitives";
import { AIBox, AIButton } from "@/components/ai/ai-assist";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { aiPost } from "@/features/ai/actions";
import { createPost, deletePost } from "./actions";

export function PostComposer({ images, compact = false, avatar }: { images: { id: string; url: string }[]; compact?: boolean; avatar?: { name: string; src: string | null } }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [aiPending, startAI] = useTransition();
  const [open, setOpen] = useState(!compact);
  const [media, setMedia] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<PostKind>("ARTWORK");
  const [aiOpen, setAiOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState<keyof typeof t.studio.tones>("professional");
  const [aiSource, setAiSource] = useState<{ source: "ai" | "fallback"; reason?: string } | null>(null);

  if (!open) {
    return (
      <Card className="flex items-center gap-3 p-4">
        {avatar && <Avatar name={avatar.name} src={avatar.src} size="md" />}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="h-11 min-w-0 flex-1 cursor-text truncate rounded-full border border-line bg-muted/60 px-4 text-left text-sm text-ink-muted hover:bg-muted"
        >
          {t.posts.composerPrompt}
        </button>
        <AIButton
          onClick={() => {
            setOpen(true);
            setAiOpen(true);
          }}
        >
          {t.posts.writeWithAI}
        </AIButton>
      </Card>
    );
  }

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">{t.posts.new}</h2>
        {!aiOpen && <AIButton onClick={() => setAiOpen(true)}>{t.posts.writeWithAI}</AIButton>}
      </div>
      {aiOpen && (
        <AIBox title={t.posts.aiTitle} onClose={() => setAiOpen(false)}>
          <Textarea value={topic} onChange={(e) => setTopic(e.target.value)} rows={2} placeholder={t.studio.postTopicPlaceholder} aria-label={t.studio.postTopic} maxLength={800} className="bg-surface" />
          <div className="flex flex-wrap items-center gap-2">
            <Select value={tone} onChange={(e) => setTone(e.target.value as keyof typeof t.studio.tones)} aria-label={t.studio.tone} className="w-44">
              {(Object.keys(t.studio.tones) as (keyof typeof t.studio.tones)[]).map((k) => (
                <option key={k} value={k}>
                  {t.studio.tones[k]}
                </option>
              ))}
            </Select>
            <AIButton
              pending={aiPending}
              disabled={topic.trim().length < 10}
              onClick={() =>
                startAI(async () => {
                  const res = await aiPost({ topic, tone });
                  if (!res.ok) {
                    toast.error(res.fieldErrors ? Object.values(res.fieldErrors)[0] : res.error);
                    return;
                  }
                  setBody(`${res.data.data.body}\n\n${res.data.data.hashtags.join(" ")}`.trim());
                  setAiSource({ source: res.data.source, reason: res.data.reason });
                })
              }
            >
              {t.ai.generate}
            </AIButton>
          </div>
          {aiSource && <AISourceNotice source={aiSource.source} reason={aiSource.reason} />}
        </AIBox>
      )}
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder={t.posts.bodyPlaceholder} maxLength={3000} aria-label={t.posts.body} autoFocus={compact && !aiOpen} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
        <Field label={t.posts.kind} htmlFor="kind">
          <Select id="kind" value={kind} onChange={(e) => setKind(e.target.value as PostKind)}>
            {Object.values(PostKind).map((k) => (
              <option key={k} value={k}>
                {labels.postKind[k]}
              </option>
            ))}
          </Select>
        </Field>
        {images.length > 0 && (
          <Field label={t.posts.attachMedia} className="min-w-0">
            <div className="flex gap-2 overflow-x-auto p-1">
              {images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  aria-pressed={media.includes(img.id)}
                  onClick={() => setMedia((m) => (m.includes(img.id) ? m.filter((x) => x !== img.id) : [...m, img.id].slice(0, 4)))}
                  className={`size-14 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-2 ring-offset-2 ${media.includes(img.id) ? "ring-brand-500" : "ring-transparent"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          </Field>
        )}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-ink-muted">{t.posts.rightsNote}</p>
        <div className="flex gap-2">
          {compact && (
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
          )}
          <Button
            disabled={pending || body.trim().length < 3}
            onClick={() =>
              start(async () => {
                const res = await createPost({ body, kind, mediaIds: media });
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(res.message);
                setBody("");
                setMedia([]);
                setAiSource(null);
                if (compact) setOpen(false);
                router.refresh();
              })
            }
          >
            {t.posts.publish}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function DeletePostButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="iconSm"
      variant="ghost"
      aria-label={t.common.delete}
      disabled={pending}
      onClick={() => {
        if (!confirm(t.posts.deleteConfirm)) return;
        start(async () => {
          const res = await deletePost(id);
          if (res.ok) toast.success(res.message);
          else toast.error(res.error);
          router.refresh();
        });
      }}
    >
      <Trash2 className="text-danger-600" />
    </Button>
  );
}
