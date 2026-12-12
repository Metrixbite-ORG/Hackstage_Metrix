"use client";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export function ShareButton({ path, title }: { path: string; title: string }) {
  async function share() {
    const url = `${window.location.origin}${path}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* user cancelled - fall back to copy */
      }
    }
    await navigator.clipboard.writeText(url);
    toast.success(t.common.linkCopied);
  }
  return (
    <Button variant="secondary" size="icon" onClick={share} aria-label={t.talent.share} title={t.talent.share}>
      <Share2 />
    </Button>
  );
}
