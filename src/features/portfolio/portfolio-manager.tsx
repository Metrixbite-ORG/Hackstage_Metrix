"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, EyeOff, Music2, Pencil, Star, Trash2, Video } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AIButton } from "@/components/ai/ai-assist";
import { Badge } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/shared";
import type { ActionResult } from "@/lib/actions";
import { PortfolioEditDialog } from "./portfolio-edit-dialog";
import { deleteItem, moveItem, toggleFeatured, toggleVisibility, updateItemDetails } from "./actions";

export type PortfolioItemView = {
  id: string;
  url: string;
  type: "IMAGE" | "VIDEO" | "AUDIO";
  title: string | null;
  description: string | null;
  tags: string[];
  isFeatured: boolean;
  visibility: "PUBLIC" | "PRIVATE";
  collectionId: string | null;
};

export function PortfolioManager({ items, collections }: { items: PortfolioItemView[]; collections: { id: string; title: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<{ item: PortfolioItemView; ai: boolean } | null>(null);

  function run(fn: () => Promise<ActionResult>) {
    start(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error);
      else if (res.message) toast.success(res.message);
      router.refresh();
    });
  }

  return (
    <>
      <div className={cn("grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4", pending && "opacity-70")}>
        {items.map((item, i) => (
          <div key={item.id} className="group overflow-hidden rounded-card border border-line bg-surface shadow-card">
            <div className="relative">
              {item.type === "IMAGE" ? (
                <MediaImage src={item.url} alt={item.title ?? ""} aspect="aspect-square" />
              ) : (
                <div className="flex aspect-square flex-col items-center justify-center gap-2 bg-night text-white">
                  {item.type === "VIDEO" ? <Video className="size-8" /> : <Music2 className="size-8" />}
                  {item.type === "AUDIO" && <audio src={item.url} controls preload="none" className="w-11/12" />}
                  {item.type === "VIDEO" && <video src={item.url} preload="metadata" muted className="absolute inset-0 size-full object-cover opacity-70" />}
                </div>
              )}
              <div className="absolute top-2 left-2 flex gap-1">
                {item.isFeatured && (
                  <Badge tone="brand">
                    <Star /> {t.portfolio.featured}
                  </Badge>
                )}
                {item.visibility === "PRIVATE" && (
                  <Badge tone="dark">
                    <EyeOff /> {t.portfolio.private}
                  </Badge>
                )}
              </div>
            </div>
            <div className="p-3">
              <p className="truncate text-sm font-semibold">{item.title || "-"}</p>
              <div className="mt-2 flex items-center gap-0.5">
                <Button size="iconSm" variant="ghost" aria-label={item.isFeatured ? t.portfolio.unfeature : t.portfolio.feature} title={item.isFeatured ? t.portfolio.unfeature : t.portfolio.feature} onClick={() => run(() => toggleFeatured(item.id))}>
                  <Star className={cn(item.isFeatured && "fill-brand-500 text-brand-500")} />
                </Button>
                <Button size="iconSm" variant="ghost" aria-label={t.portfolio.moveUp} title={t.portfolio.moveUp} disabled={i === 0} onClick={() => run(() => moveItem(item.id, "up"))}>
                  <ArrowUp />
                </Button>
                <Button size="iconSm" variant="ghost" aria-label={t.portfolio.moveDown} title={t.portfolio.moveDown} disabled={i === items.length - 1} onClick={() => run(() => moveItem(item.id, "down"))}>
                  <ArrowDown />
                </Button>
                <Button size="iconSm" variant="ghost" aria-label={t.portfolio.visibility} title={item.visibility === "PUBLIC" ? t.portfolio.public : t.portfolio.private} onClick={() => run(() => toggleVisibility(item.id))}>
                  {item.visibility === "PUBLIC" ? <Eye /> : <EyeOff />}
                </Button>
                <Button size="iconSm" variant="ghost" aria-label={t.common.edit} title={t.common.edit} onClick={() => setEditing({ item, ai: false })}>
                  <Pencil />
                </Button>
                <Button
                  size="iconSm"
                  variant="ghost"
                  className="ml-auto"
                  aria-label={t.common.delete}
                  title={t.common.delete}
                  onClick={() => {
                    if (confirm(t.portfolio.deleteConfirm)) run(() => deleteItem(item.id));
                  }}
                >
                  <Trash2 className="text-danger-600" />
                </Button>
              </div>
              <AIButton size="sm" className="mt-2 w-full justify-center" onClick={() => setEditing({ item, ai: true })}>
                {t.portfolio.aiCta}
              </AIButton>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <PortfolioEditDialog
          key={editing.item.id}
          item={editing.item}
          collections={collections}
          startWithAI={editing.ai}
          onClose={() => setEditing(null)}
          onSave={(values) => {
            const id = editing.item.id;
            setEditing(null);
            run(() => updateItemDetails(id, values));
          }}
        />
      )}
    </>
  );
}
