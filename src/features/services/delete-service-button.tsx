"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { deleteService } from "./actions";

export function DeleteServiceButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="iconSm"
      variant="ghost"
      aria-label={t.common.delete}
      disabled={pending}
      onClick={() => {
        if (!confirm(t.services.deleteConfirm)) return;
        start(async () => {
          const res = await deleteService(id);
          if (!res.ok) toast.error(res.error);
          router.refresh();
        });
      }}
    >
      <Trash2 className="text-danger-600" />
    </Button>
  );
}
