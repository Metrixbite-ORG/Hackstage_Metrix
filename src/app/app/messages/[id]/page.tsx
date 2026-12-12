import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarCheck } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { markConversationRead } from "@/server/services/messaging";
import { Avatar, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/shared";
import { Composer, ScrollToBottom, ThreadPoller } from "@/features/messages/thread-client";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/app/messages/${id}`);
  const conversation = await db.conversation.findFirst({
    // Only participants can load a conversation.
    where: { id, participants: { some: { userId: user.id } } },
    include: {
      participants: { include: { user: { select: { id: true, name: true, image: true } } } },
      messages: { orderBy: { createdAt: "asc" }, take: 300 },
      booking: { select: { id: true, requirements: true } },
    },
  });
  if (!conversation) notFound();
  await markConversationRead(user.id, id);
  const other = conversation.participants.find((p) => p.userId !== user.id)?.user;
  const nameOf = (uid: string) => conversation.participants.find((p) => p.userId === uid)?.user;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <ThreadPoller />
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="iconSm" aria-label={t.common.back}>
          <Link href="/app/messages">
            <ArrowLeft />
          </Link>
        </Button>
        <Avatar src={other?.image} name={other?.name ?? "?"} />
        <h1 className="text-xl font-extrabold">{other?.name ?? t.messages.title}</h1>
        {conversation.booking && (
          <Button asChild variant="secondary" size="sm" className="ml-auto">
            <Link href={`/app/bookings/${conversation.booking.id}`}>
              <CalendarCheck /> {t.messages.openBooking}
            </Link>
          </Button>
        )}
      </div>
      {conversation.booking && (
        <p className="truncate text-xs text-ink-muted">
          {t.messages.booking}: {conversation.booking.requirements}
        </p>
      )}
      <Card className="flex h-[60vh] flex-col overflow-hidden">
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {conversation.messages.length ? (
            conversation.messages.map((m) => {
              const mine = m.senderId === user.id;
              const sender = nameOf(m.senderId);
              return (
                <div key={m.id} className={cn("flex items-end gap-2", mine && "flex-row-reverse")}>
                  {!mine && <Avatar src={sender?.image} name={sender?.name ?? "?"} size="xs" />}
                  <div className={cn("max-w-[75%] rounded-2xl px-4 py-2.5 text-sm", mine ? "rounded-br-sm bg-brand-600 text-white" : "rounded-bl-sm bg-muted text-ink")}>
                    <p className="whitespace-pre-line">{m.body}</p>
                    <p className={cn("mt-1 text-[10px]", mine ? "text-white/70" : "text-ink-faint")}>{formatRelative(m.createdAt)}</p>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="py-10 text-center text-sm text-ink-muted">{t.messages.noMessages}</p>
          )}
          <ScrollToBottom dep={conversation.messages.length} />
        </div>
        <div className="border-t border-line p-3">
          <Composer conversationId={id} />
        </div>
      </Card>
      <Notice tone="neutral">{t.messages.privacy}</Notice>
    </div>
  );
}
