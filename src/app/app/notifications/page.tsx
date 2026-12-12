import Link from "next/link";
import { Bell } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { formatRelative } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/shared";
import { Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { markAllNotificationsRead, markNotificationRead } from "@/features/account/notification-actions";
import { safeNextPath } from "@/lib/safe-redirect";

export default async function NotificationsPage() {
  const user = await requireUser("/app/notifications");
  const notifications = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  const unread = notifications.filter((n) => !n.readAt).length;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={t.notifications.title}
        actions={
          unread > 0 && (
            <form action={markAllNotificationsRead}>
              <Button variant="secondary" size="sm" type="submit">
                {t.notifications.markAllRead}
              </Button>
            </form>
          )
        }
      />
      {notifications.length ? (
        <Card className="divide-y divide-line">
          {notifications.map((n) => (
            <form key={n.id} action={markNotificationRead.bind(null, n.id, safeNextPath(n.link, "/app/notifications"))}>
              <button type="submit" className="flex w-full cursor-pointer items-start gap-3 p-4 text-left hover:bg-muted/60">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : "bg-brand-600"}`} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm ${n.readAt ? "text-ink-soft" : "font-bold text-ink"}`}>{n.title}</span>
                  {n.body && <span className="mt-0.5 block truncate text-sm text-ink-muted">{n.body}</span>}
                  <span className="mt-1 block text-xs text-ink-faint">{formatRelative(n.createdAt)}</span>
                </span>
              </button>
            </form>
          ))}
        </Card>
      ) : (
        <EmptyState icon={Bell} title={t.notifications.empty} action={<Link href="/explore" className="text-sm font-semibold text-brand-700">{t.nav.explore}</Link>} />
      )}
    </div>
  );
}
