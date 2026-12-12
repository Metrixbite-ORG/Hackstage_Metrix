"use client";
import { useTransition } from "react";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button, type ButtonProps } from "@/components/ui/button";
import { startConversation } from "./actions";

export function ContactButton({
  userId,
  bookingId,
  signedIn,
  loginNext,
  variant = "secondary",
}: {
  userId: string;
  bookingId?: string;
  signedIn: boolean;
  loginNext: string;
  variant?: ButtonProps["variant"];
}) {
  const [pending, start] = useTransition();
  if (!signedIn) {
    return (
      <Button asChild variant={variant}>
        <Link href={`/login?next=${encodeURIComponent(loginNext)}`}>
          <MessageSquare /> {t.messages.contact}
        </Link>
      </Button>
    );
  }
  return (
    <Button
      variant={variant}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await startConversation(userId, bookingId);
          if (res && !res.ok) toast.error(res.error);
        })
      }
    >
      <MessageSquare /> {t.messages.contact}
    </Button>
  );
}
