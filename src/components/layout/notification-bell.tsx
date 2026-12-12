import Link from "next/link";
import { Bell } from "lucide-react";
import { t } from "@/lib/i18n";

export function NotificationBell({ count }: { count: number }) {
  return (
    <Link
      href="/app/notifications"
      className="relative inline-flex size-10 items-center justify-center rounded-full text-ink-soft hover:bg-muted hover:text-ink"
      aria-label={count > 0 ? `${t.nav.notifications} (${count})` : t.nav.notifications}
    >
      <Bell className="size-5" />
      {count > 0 && (
        <span className="absolute top-1.5 right-1.5 flex min-w-4 items-center justify-center rounded-full bg-coral-500 px-1 text-[10px] font-bold text-white">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
