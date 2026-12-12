"use client";
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { formatRelative } from "@/lib/format";
import { addComment } from "./actions";

type C = { id: string; body: string; authorName: string; createdAt: Date };

export function CommentSection({ postId, comments, count, leading, defaultOpen = false }: { postId: string; comments: C[]; count: number; leading?: React.ReactNode; defaultOpen?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(defaultOpen);
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();

  function submit() {
    if (!body.trim()) return;
    start(async () => {
      const res = await addComment(postId, body);
      if (!res.ok) {
        if (res.requiresAuth) {
          toast.info(t.comments.loginToComment);
          router.push(`/login?next=${encodeURIComponent(pathname)}`);
        } else toast.error(t.common.error);
        return;
      }
      setBody("");
      router.refresh();
    });
  }

  return (
    <div>
      <div className="flex items-center gap-1">
        {leading}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-sm font-semibold text-ink-muted hover:bg-muted hover:text-ink"
        >
          <MessageCircle className="size-4" /> {count > 0 ? count : ""} <span className="sr-only">{t.comments.title}</span>
        </button>
      </div>
      {open && (
        <div className="mt-2 space-y-2 border-t border-line pt-3">
          {comments.map((c) => (
            <div key={c.id} className="text-sm">
              <span className="font-semibold text-ink">{c.authorName}</span> <span className="text-ink-soft">{c.body}</span>
              <span className="ml-1 text-xs text-ink-faint">· {formatRelative(c.createdAt)}</span>
            </div>
          ))}
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <input
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t.comments.placeholder}
              aria-label={t.comments.placeholder}
              maxLength={1000}
              className="h-9 flex-1 rounded-full border border-line bg-canvas px-3 text-sm focus:border-brand-400 focus:outline-none"
            />
            <button type="submit" disabled={pending || !body.trim()} aria-label={t.comments.send} className="cursor-pointer rounded-full p-2 text-brand-700 hover:bg-brand-50 disabled:opacity-40">
              <Send className="size-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
