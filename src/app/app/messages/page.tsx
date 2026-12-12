import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { formatRelative } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/shared";
import { Avatar, Card } from "@/components/ui/primitives";

export default async function MessagesPage() {
  const user = await requireUser("/app/messages");
  const parts = await db.conversationParticipant.findMany({
    where: { userId: user.id },
    orderBy: { conversation: { lastMessageAt: "desc" } },
    take: 100,
    include: {
      conversation: {
        include: {
          participants: { where: { userId: { not: user.id } }, include: { user: { select: { name: true, image: true } } } },
          messages: { orderBy: { createdAt: "desc" }, take: 1 },
          booking: { select: { id: true } },
        },
      },
    },
  });
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.messages.title} subtitle={t.messages.subtitle} />
      {parts.length ? (
        <Card className="divide-y divide-line">
          {parts.map((p) => {
            const other = p.conversation.participants[0]?.user;
            const last = p.conversation.messages[0];
            const unread = !!last && last.senderId !== user.id && (!p.lastReadAt || last.createdAt > p.lastReadAt);
            return (
              <Link key={p.conversationId} href={`/app/messages/${p.conversationId}`} className="flex items-center gap-3 p-4 hover:bg-muted/60">
                <Avatar src={other?.image} name={other?.name ?? "?"} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`truncate ${unread ? "font-extrabold" : "font-semibold"}`}>{other?.name ?? "-"}</p>
                    <span className="shrink-0 text-xs text-ink-faint">{formatRelative(p.conversation.lastMessageAt)}</span>
                  </div>
                  <p className={`truncate text-sm ${unread ? "text-ink" : "text-ink-muted"}`}>
                    {last ? `${last.senderId === user.id ? `${t.messages.you}: ` : ""}${last.body}` : t.messages.noMessages}
                  </p>
                </div>
                {unread && <span className="size-2.5 shrink-0 rounded-full bg-brand-600" aria-label="necitit" />}
              </Link>
            );
          })}
        </Card>
      ) : (
        <EmptyState icon={MessageSquare} title={t.messages.empty} />
      )}
    </div>
  );
}
