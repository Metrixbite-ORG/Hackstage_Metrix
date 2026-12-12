"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { QrCode } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { enableContentCollection } from "./actions";

export function EnableCollectionButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await enableContentCollection(eventId);
          if (!res.ok) toast.error(res.error);
          router.refresh();
        })
      }
    >
      <QrCode /> {t.content.enable}
    </Button>
  );
}
