import QRCode from "qrcode";
import { Download, QrCode, Scale } from "lucide-react";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { t } from "@/lib/i18n";
import { formatRelative } from "@/lib/format";
import { mediaUrl } from "@/server/storage/urls";
import { Badge, Card } from "@/components/ui/primitives";
import { MediaImage, Notice } from "@/components/shared";
import { EnableCollectionButton } from "./enable-collection-button";
import { CopyLinkButton } from "./copy-link-button";

/** Organizer view: shareable link + QR, and the submissions they are allowed to see. */
export async function ContentCollectionCard({ eventId, submissionCode }: { eventId: string; submissionCode: string | null }) {
  const link = submissionCode ? `${env.APP_URL.replace(/\/$/, "")}/c/${submissionCode}` : null;
  const qr = link ? await QRCode.toDataURL(link, { width: 480, margin: 1, color: { dark: "#17151c", light: "#ffffff" } }) : null;
  // Private submissions are never shown to organizers.
  const submissions = await db.contentSubmission.findMany({
    where: { eventId, visibility: { not: "PRIVATE" } },
    orderBy: { createdAt: "desc" },
    take: 48,
    include: { mediaAsset: true, contributor: { select: { name: true } } },
  });
  return (
    <Card className="p-6">
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-1 space-y-3">
          <p className="flex items-center gap-2 text-lg font-bold">
            <QrCode className="size-5 text-brand-600" /> {t.content.title}
          </p>
          <p className="text-sm text-ink-muted">{t.content.subtitle}</p>
          {link && qr ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={t.content.link} className="size-36 rounded-xl border border-line" />
              <div className="min-w-0 space-y-2">
                <p className="text-xs font-semibold text-ink-muted">{t.content.link}</p>
                <p className="truncate rounded-lg bg-muted px-3 py-2 font-mono text-xs">{link}</p>
                <div className="flex flex-wrap gap-2">
                  <CopyLinkButton value={link} />
                  <a href={qr} download="rise-qr.png" className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm font-semibold hover:bg-muted">
                    <Download className="size-4" /> {t.content.downloadQr}
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <EnableCollectionButton eventId={eventId} />
          )}
          <Notice tone="neutral" icon={Scale}>
            {t.content.rightsNote}
          </Notice>
        </div>
      </div>
      <div className="mt-6">
        <p className="mb-3 font-bold">
          {t.content.library} ({submissions.length})
        </p>
        {submissions.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {submissions.map((s) => (
              <figure key={s.id} className="overflow-hidden rounded-xl border border-line">
                {s.mediaAsset.type === "VIDEO" ? (
                  <video src={mediaUrl(s.mediaAsset)} preload="metadata" controls className="aspect-square w-full bg-night object-cover" />
                ) : (
                  <MediaImage src={mediaUrl(s.mediaAsset, "thumb")} alt={s.description ?? ""} aspect="aspect-square" />
                )}
                <figcaption className="space-y-1 p-2 text-xs">
                  <p className="truncate font-semibold">
                    {t.content.contributor}: {s.contributor.name}
                  </p>
                  <p className="text-ink-faint">{formatRelative(s.createdAt)}</p>
                  <div className="flex flex-wrap gap-1">
                    <Badge tone="outline">{t.content.visibilityOptions[s.visibility]}</Badge>
                    <Badge tone={s.openToLicensing ? "success" : "neutral"}>{s.openToLicensing ? t.content.openToLicensing : t.content.notOpen}</Badge>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="text-sm text-ink-muted">{t.content.libraryEmpty}</p>
        )}
      </div>
    </Card>
  );
}
