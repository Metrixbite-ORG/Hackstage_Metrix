import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Scale } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { fmt, labels, t } from "@/lib/i18n";
import { formatDate, formatMoney, formatRelative, toDateInput, toMajor } from "@/lib/format";
import { mediaUrl } from "@/server/storage/urls";
import { licenseRole } from "@/server/services/licensing";
import { canActivate, suggestRightsChecks } from "@/server/services/licensing-rules";
import { MediaImage, Notice, PageHeader } from "@/components/shared";
import { Badge, Card } from "@/components/ui/primitives";
import { LicenseOrgActions, RightsCheckRow, TermsResponse } from "@/features/licensing/license-controls";

export default async function LicensePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/app/licenses/${id}`);
  const request = await db.licenseRequest.findUnique({
    where: { id },
    include: {
      campaign: { select: { name: true, organizationId: true } },
      organization: { select: { name: true } },
      recipient: { select: { name: true } },
      submission: { include: { mediaAsset: true, event: { select: { name: true } } } },
      terms: { orderBy: { version: "desc" }, include: { proposedBy: { select: { name: true } } } },
      rightsChecks: { include: { reviewedBy: { select: { name: true } } } },
    },
  });
  if (!request) notFound();
  // Only the creator or authorized members of the requesting organization may view a request.
  const role = await licenseRole(user.id, request);
  if (!role) notFound();

  const latest = request.terms[0];
  const accepted = request.terms.find((v) => v.status === "ACCEPTED");
  const waitingOn = latest?.status === "PROPOSED" ? (latest.proposedBySide === "ORGANIZATION" ? "creator" : "organization") : null;
  const suggested = suggestRightsChecks(request.submission.mediaAsset);
  const verdict = canActivate({
    requestStatus: request.status,
    checks: request.rightsChecks,
    compensationStatus: request.compensationStatus,
    activatedAt: null,
    endDate: accepted?.endDate ?? null,
  });
  const order = ["COPYRIGHT", "MUSIC", "PERFORMER", "IMAGE_PRIVACY", "EVENT_RESTRICTIONS", "THIRD_PARTY"];
  const checks = [...request.rightsChecks].sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
  const termsDefaults = latest
    ? {
        intendedUsage: latest.intendedUsage,
        platforms: latest.platforms.join(", "),
        paidAdvertising: latest.paidAdvertising,
        territory: latest.territory,
        startDate: toDateInput(latest.startDate),
        endDate: toDateInput(latest.endDate),
        editingAllowed: latest.editingAllowed,
        attribution: latest.attribution ?? "",
        compensationRon: toMajor(latest.compensationMinor) ?? 0,
        additionalTerms: latest.additionalTerms ?? "",
      }
    : {};

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${t.licensing.requestTitle}`}
        subtitle={`${t.licensing.campaign}: ${request.campaign.name} · ${t.licensing.from}: ${request.organization.name}`}
        eyebrow={
          <div className="flex flex-wrap gap-2">
            <Badge tone="brand">
              {t.licensing.requestStatus}: {labels.licenseRequestStatus[request.status]}
            </Badge>
            <Badge tone={request.licenseStatus === "ACTIVE" ? "success" : request.licenseStatus === "REJECTED" ? "danger" : "warning"}>
              {t.licensing.licenseStatus}: {labels.licenseStatus[request.licenseStatus]}
            </Badge>
            <Badge tone="outline">
              {t.licensing.compensationStatus}: {labels.compensationStatus[request.compensationStatus]}
            </Badge>
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <MediaImage src={mediaUrl(request.submission.mediaAsset, "thumb")} alt={request.submission.description ?? ""} aspect="aspect-square" />
            <div className="space-y-1 p-4 text-sm">
              <p className="font-bold">{request.submission.event.name}</p>
              <p className="text-ink-muted">
                {t.content.contributor}: {request.recipient.name}
              </p>
              {request.submission.description && <p className="text-ink-soft">{request.submission.description}</p>}
            </div>
          </Card>
          {role === "organization" && request.licenseStatus === "ACTIVE" && (
            <Card className="space-y-2 p-4">
              <a
                href={`/api/media/${request.submission.mediaAssetId}?download=1`}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-soft"
              >
                <Download className="size-4" /> {t.licensing.downloadOriginal}
              </a>
              <p className="text-xs text-ink-muted">{t.licensing.downloadWarning}</p>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {waitingOn === role ? (
            <TermsResponse requestId={request.id} defaults={termsDefaults} />
          ) : (
            waitingOn && <Notice tone="info">{waitingOn === "creator" ? t.licensing.waitingCreator : t.licensing.waitingOrg}</Notice>
          )}

          <Card className="p-5">
            <p className="mb-3 font-bold">{t.licensing.terms}</p>
            <ol className="space-y-3">
              {request.terms.map((v) => (
                <li key={v.id} className="rounded-xl border border-line p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold">
                      {fmt(t.licensing.version, { n: v.version })} · {t.licensing.proposedBy[v.proposedBySide as "ORGANIZATION" | "CREATOR"]}
                    </p>
                    <Badge tone={v.status === "ACCEPTED" ? "success" : v.status === "PROPOSED" ? "warning" : "neutral"}>
                      {v.status === "ACCEPTED" ? labels.licenseRequestStatus.ACCEPTED : v.status === "PROPOSED" ? labels.offerStatus.PENDING : v.status === "REJECTED" ? labels.offerStatus.DECLINED : labels.offerStatus.SUPERSEDED}
                    </Badge>
                  </div>
                  <dl className="mt-2 grid gap-x-6 gap-y-1 text-ink-soft sm:grid-cols-2">
                    <div><dt className="inline text-ink-muted">{t.licensing.usage}: </dt><dd className="inline">{v.intendedUsage}</dd></div>
                    <div><dt className="inline text-ink-muted">{t.licensing.platforms.split(" (")[0]}: </dt><dd className="inline">{v.platforms.join(", ")}</dd></div>
                    <div><dt className="inline text-ink-muted">{t.licensing.territory}: </dt><dd className="inline">{v.territory}</dd></div>
                    <div><dt className="inline text-ink-muted">{t.licensing.start}: </dt><dd className="inline">{formatDate(v.startDate)} - {formatDate(v.endDate)}</dd></div>
                    <div><dt className="inline text-ink-muted">{t.licensing.compensation.split(" (")[0]}: </dt><dd className="inline">{v.compensationMinor ? formatMoney(v.compensationMinor, v.currency) : "0"}</dd></div>
                    <div><dt className="inline text-ink-muted">{v.paidAdvertising ? t.licensing.paidAds : t.licensing.organic}</dt>{v.editingAllowed ? ` · ${t.licensing.editing.split(" (")[0]}` : ""}</div>
                    {v.attribution && <div><dt className="inline text-ink-muted">{t.licensing.attribution.split(" (")[0]}: </dt><dd className="inline">{v.attribution}</dd></div>}
                    {v.additionalTerms && <div className="sm:col-span-2"><dt className="inline text-ink-muted">{t.licensing.terms}: </dt><dd className="inline">{v.additionalTerms}</dd></div>}
                  </dl>
                  <p className="mt-2 text-xs text-ink-faint">
                    {v.proposedBy.name} · {formatRelative(v.createdAt)}
                  </p>
                </li>
              ))}
            </ol>
          </Card>

          <Card className="space-y-3 p-5">
            <p className="flex items-center gap-2 font-bold">
              <Scale className="size-4 text-brand-600" /> {t.licensing.rightsReview}
            </p>
            <Notice tone="warning">{t.licensing.rightsHint}</Notice>
            {checks.map((c) => (
              <RightsCheckRow
                key={c.id}
                requestId={request.id}
                category={c.category}
                status={c.status}
                note={c.note}
                evidenceRef={c.evidenceRef}
                reviewer={c.reviewedBy ? `${c.reviewedBy.name} · ${c.reviewedAt ? formatRelative(c.reviewedAt) : ""}` : null}
                suggested={suggested.includes(c.category)}
                locked={role !== "organization" || request.licenseStatus === "ACTIVE"}
              />
            ))}
          </Card>

          {role === "organization" && request.licenseStatus !== "ACTIVE" && request.status === "ACCEPTED" && (
            <Card className="space-y-3 p-5">
              {!verdict.ok && (
                <Notice tone="warning">
                  {t.licensing.cannotActivate} {verdict.reasons.map((r) => t.licensing.blockers[r]).join(", ")}.
                </Notice>
              )}
              <LicenseOrgActions requestId={request.id} canPay={request.compensationStatus === "PENDING"} canActivateNow={verdict.ok} />
            </Card>
          )}
          {request.licenseStatus === "ACTIVE" && accepted && (
            <Notice tone="info">
              {labels.licenseStatus.ACTIVE} · {t.licensing.expires}: {formatDate(accepted.endDate)} · {accepted.platforms.join(", ")} · {accepted.territory}
            </Notice>
          )}
          {role === "organization" && (
            <Link href={`/app/organizations/${request.campaign.organizationId}/licenses`} className="text-sm font-semibold text-brand-700 hover:underline">
              {t.licensing.orgTitle} →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
