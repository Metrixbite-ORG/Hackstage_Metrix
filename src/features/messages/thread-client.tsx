"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { sendMessageAction } from "./actions";

/** Lightweight real-time substitute: refreshes the server-rendered thread every few seconds. */
export function ThreadPoller({ intervalMs = 6000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);
  return null;
}

export function ScrollToBottom({ dep }: { dep: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "end" });
  }, [dep]);
  return <div ref={ref} />;
}

export function Composer({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  function send() {
    if (!body.trim()) return;
    start(async () => {
      const res = await sendMessageAction(conversationId, body);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setBody("");
      router.refresh();
    });
  }
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
        placeholder={t.messages.placeholder}
        aria-label={t.messages.placeholder}
        rows={2}
        maxLength={4000}
        className="min-h-12 flex-1"
      />
      <Button type="submit" disabled={pending || !body.trim()} aria-label={t.messages.send}>
        <Send /> {t.messages.send}
      </Button>
    </form>
  );
}
