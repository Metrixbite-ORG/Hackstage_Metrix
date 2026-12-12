"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/overlays";
import { AIBox, AIButton } from "@/components/ai/ai-assist";
import { AISourceNotice } from "@/features/ai/ai-source-notice";
import { aiPortfolioItem } from "@/features/ai/actions";
import type { PortfolioItemView } from "./portfolio-manager";

/** Edit a portfolio item; AI can suggest title, description and tags (fills the fields only). */
export function PortfolioEditDialog({
  item,
  collections,
  startWithAI,
  onClose,
  onSave,
}: {
  item: PortfolioItemView;
  collections: { id: string; title: string }[];
  startWithAI: boolean;
  onClose: () => void;
  onSave: (values: { title: string; description: string; tags: string; collectionId?: string }) => void;
}) {
  const [title, setTitle] = useState(item.title ?? "");
  const [description, setDescription] = useState(item.description ?? "");
  const [tags, setTags] = useState(item.tags.join(", "));
  const [collectionId, setCollectionId] = useState(item.collectionId ?? "");
  const [aiOpen, setAiOpen] = useState(startWithAI);
  const [context, setContext] = useState("");
  const [source, setSource] = useState<{ source: "ai" | "fallback"; reason?: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={t.common.edit}>
        <div className="flex flex-col gap-4">
          {aiOpen ? (
            <AIBox title={t.portfolio.aiTitle} onClose={() => setAiOpen(false)}>
              <Input value={context} onChange={(e) => setContext(e.target.value)} placeholder={t.portfolio.aiContext} aria-label={t.portfolio.aiContext} maxLength={1200} className="bg-surface" />
              <AIButton
                pending={pending}
                onClick={() =>
                  start(async () => {
                    const res = await aiPortfolioItem({ itemId: item.id, context });
                    if (!res.ok) {
                      toast.error(res.error);
                      return;
                    }
                    setTitle(res.data.data.title);
                    setDescription(res.data.data.description);
                    setTags(res.data.data.tags.join(", "));
                    setSource({ source: res.data.source, reason: res.data.reason });
                  })
                }
              >
                {t.profileEditor.aiFill}
              </AIButton>
              {source && <AISourceNotice source={source.source} reason={source.reason} />}
            </AIBox>
          ) : (
            <AIButton size="sm" className="self-start" onClick={() => setAiOpen(true)}>
              {t.portfolio.aiCta}
            </AIButton>
          )}
          <Field label={t.portfolio.titleLabel} htmlFor="pf-title">
            <Input id="pf-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          </Field>
          <Field label={t.portfolio.description} htmlFor="pf-description">
            <Textarea id="pf-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1500} />
          </Field>
          <Field label={t.portfolio.tags} htmlFor="pf-tags">
            <Input id="pf-tags" value={tags} onChange={(e) => setTags(e.target.value)} />
          </Field>
          {collections.length > 0 && (
            <Field label={t.portfolio.collection} htmlFor="pf-collection">
              <Select id="pf-collection" value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
                <option value="">{t.portfolio.noCollection}</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Button onClick={() => onSave({ title, description, tags, collectionId: collectionId || undefined })}>{t.common.save}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
