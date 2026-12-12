import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin } from "lucide-react";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getCurrentUser } from "@/lib/auth/session";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/shared";
import { SubmitContentForm } from "@/features/content/submit-form";

export const metadata: Metadata = { title: t.content.submitTitle, robots: { index: false } };
export const dynamic = "force-dynamic";

/** Mobile-first attendee upload page reached via the event's link or QR code. */
export default async function SubmitContentPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const event = await db.event.findUnique({
    where: { submissionCode: code },
    select: { name: true, startDate: true, city: true, coverUrl: true, organization: { select: { name: true } } },
  });
  if (!event) notFound();
  const user = await getCurrentUser();
  return (
    <div className="container-page max-w-xl py-8">
      <Card className="overflow-hidden">
        <MediaImage src={event.coverUrl} alt={event.name} aspect="aspect-[16/7]" />
        <div className="space-y-5 p-6">
          <div>
            <p className="text-xs font-bold tracking-wide text-brand-700 uppercase">{event.organization?.name}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{event.name}</h1>
            <div className="mt-2 flex flex-wrap gap-3 text-sm text-ink-muted">
              {event.startDate && (
                <span className="flex items-center gap-1">
                  <CalendarDays className="size-4" /> {formatDate(event.startDate)}
                </span>
              )}
              {event.city && (
                <span className="flex items-center gap-1">
                  <MapPin className="size-4" /> {event.city}
                </span>
              )}
            </div>
          </div>
          <div>
            <h2 className="font-bold">{t.content.submitTitle}</h2>
            <p className="text-sm text-ink-muted">{t.content.submitSubtitle}</p>
          </div>
          {user ? (
            <SubmitContentForm code={code} maxMb={env.MAX_UPLOAD_SIZE_MB} />
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-ink-soft">{t.content.loginToSubmit}</p>
              <div className="flex gap-2">
                <Button asChild>
                  <Link href={`/register?next=/c/${code}`}>{t.nav.register}</Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link href={`/login?next=/c/${code}`}>{t.nav.login}</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
