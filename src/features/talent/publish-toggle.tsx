"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { setProfilePublished } from "./actions";

export function PublishToggle({ published }: { published: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant={published ? "secondary" : "primary"}
      disabled={pending}
      title={t.profileEditor.publishHint}
      onClick={() =>
        start(async () => {
          const res = await setProfilePublished(!published);
          if (res.ok) toast.success(res.message);
          else toast.error(res.error);
          router.refresh();
        })
      }
    >
      {published ? <EyeOff /> : <Eye />} {published ? t.common.unpublish : t.common.publish}
    </Button>
  );
}
