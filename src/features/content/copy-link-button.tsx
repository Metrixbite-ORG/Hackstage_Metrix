"use client";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export function CopyLinkButton({ value }: { value: string }) {
  return (
    <Button
      size="sm"
      variant="secondary"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        toast.success(t.common.linkCopied);
      }}
    >
      <Copy /> {t.common.copyLink}
    </Button>
  );
}
