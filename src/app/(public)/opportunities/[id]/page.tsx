import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, CalendarDays, Clock, MapPin, Repeat, Users, Wallet } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { labels, t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { getMembership } from "@/server/permissions";
import { mediaUrl } from "@/server/storage/urls";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { DemoBadge, Notice } from "@/components/shared";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatBudget } from "@/features/opportunities/budget";
import { ApplyDialog } from "@/features/opportunities/apply-dialog";

export const dynamic = "force-dynamic";

async function load(id: string) {
  return db.opportunity.findUnique({
    where: { id },
    include: {
      organization: true,
      createdBy: { select: { name: true } },
      event: { select: { name: true, visibility: true, slug: true } },
      categories: { include: { category: true } },
      skills: { include: { skill: true } },
      _count: { select: { applications: true } },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const o = await db.opportunity.findUnique({ where: { id }, select: { title: true, status: true } });
  return { title: o && o.status !== "DRAFT" ? o.title : t.common.notFound };
}

export default async function OpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [o, user] = await Promise.all([load(id), getCurrentUser()]);
  if (!o) notFound();
  const isManager = !!user && (o.createdById === user.id || (!!o.organizationId && !!(await getMembership(user.id, o.organizationId))));
  // Drafts are visible only to their managers.
  if (o.status === "DRAFT" && !isManager) notFound();

  const talent = user?.talentProfile ?? null;
  const [application, images] = await Promise.all([
    talent ? db.application.findUnique({ where: { opportunityId_talentProfileId: { opportunityId: o.id, talentProfileId: talent.id } } }) : null,
    talent
      ? db.mediaAsset.findMany({ where: { ownerId: user!.id, type: "IMAGE", visibility: "PUBLIC" }, orderBy: { createdAt: "desc" }, take: 20 })
      : [],
  ]);
  const open = o.status === "PUBLISHED" && (!o.applicationDeadline || o.applicationDeadline >= new Date());
  const publisher = o.organization?.name ?? o.createdBy.name;

  const facts = [
    { icon: Wallet, label: t.opportunities.budgetType, value: `${formatBudget(o)} · ${labels.budgetType[o.budgetType]}` },
    { icon: MapPin, label: t.opportunities.workMode, value: `${labels.workMode[o.workMode]}${o.city ? ` · ${o.city}` : ""}` },
    o.startDate && { icon: CalendarDays, label: t.opportunities.startDate, value: `${formatDate(o.startDate)}${o.endDate ? ` - ${formatDate(o.endDate)}` : ""}` },
    o.recurrence && { icon: Repeat, label: t.opportunities.recurrence, value: o.recurrence },
    o.durationText && { icon: Clock, label: t.opportunities.duration, value: o.durationText },
    { icon: Users, label: t.opportunities.artistsNeeded, value: String(o.artistsNeeded) },
    o.applicationDeadline && { icon: CalendarDays, label: t.opportunities.deadline, value: formatDate(o.applicationDeadline) },
  ].filter((v): v is { icon: typeof Wallet; label: string; value: string } => !!v);

  let cta: React.ReactNode;
  if (isManager) {
    cta = (
      <Button asChild size="lg" variant="dark">
        <Link href={`/app/opportunities/${o.id}/applicants`}>{t.opportunities.viewApplicants}</Link>
      </Button>
    );
  } else if (!open) {
    cta = <Notice tone="neutral">{t.opportunities.closed}</Notice>;
  } else if (!user) {
    cta = (
      <Button asChild size="lg">
        <Link href={`/login?next=/opportunities/${o.id}`}>{t.opportunities.applyTitle}</Link>
      </Button>
    );
  } else if (!talent) {
    cta = (
      <div className="space-y-3">
        <Notice tone="info">{t.opportunities.needTalent}</Notice>
        <Button asChild>
          <Link href="/app/talent/activate">{t.nav.activateTalent}</Link>
        </Button>
      </div>
    );
  } else if (application && application.status !== "WITHDRAWN") {
    cta = (
      <div className="space-y-2">
        <Notice tone="info">{t.opportunities.applied}</Notice>
        <StatusBadge kind="application" status={application.status} />
      </div>
    );
  } else {
    cta = <ApplyDialog opportunityId={o.id} images={images.map((m) => ({ id: m.id, url: mediaUrl(m) }))} />;
  }

  return (
    <div className="container-page py-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{labels.opportunityType[o.type]}</Badge>
            {o.status !== "PUBLISHED" && <StatusBadge kind="opportunity" status={o.status} />}
            {o.budgetType === "UNPAID" && <Badge tone="warning">{t.opportunities.unpaidWarning}</Badge>}
            {o.isDemo && <DemoBadge />}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{o.title}</h1>
          <div className="mt-4 flex items-center gap-3">
            <Avatar src={o.organization?.logoUrl} name={publisher} size="md" className="rounded-xl" />
            <div>
              <p className="flex items-center gap-1 font-semibold">
                {o.organization ? (
                  <Link href={`/organizations/${o.organization.slug}`} className="hover:text-brand-700">
                    {publisher}
                  </Link>
                ) : (
                  publisher
                )}
                {o.organization?.isVerified && <BadgeCheck className="size-4 text-brand-600" />}
              </p>
              <p className="text-xs text-ink-muted">
                {t.opportunities.publishedBy} · {formatDate(o.createdAt)}
                {o.event && o.event.visibility === "PUBLIC" ? ` · ${o.event.name}` : ""}
              </p>
            </div>
          </div>
          <div className="mt-8 space-y-6">
            <p className="leading-relaxed whitespace-pre-line text-ink-soft">{o.description}</p>
            {o.requirements && (
              <div>
                <h2 className="mb-1 font-bold">{t.opportunities.requirements}</h2>
                <p className="text-sm leading-relaxed whitespace-pre-line text-ink-muted">{o.requirements}</p>
              </div>
            )}
            {o.applicationInstructions && (
              <div>
                <h2 className="mb-1 font-bold">{t.opportunities.instructions}</h2>
                <p className="text-sm leading-relaxed whitespace-pre-line text-ink-muted">{o.applicationInstructions}</p>
              </div>
            )}
            {(o.categories.length > 0 || o.skills.length > 0) && (
              <div className="flex flex-wrap gap-1.5">
                {o.categories.map((c) => (
                  <Badge key={c.categoryId} tone="brand">
                    {c.category.name}
                  </Badge>
                ))}
                {o.skills.map((s) => (
                  <Badge key={s.skillId}>{s.skill.name}</Badge>
                ))}
              </div>
            )}
          </div>
        </div>
        <aside className="space-y-4">
          <Card className="space-y-4 p-5">
            {facts.map((f) => (
              <div key={f.label} className="flex items-start gap-3">
                <f.icon className="mt-0.5 size-4 shrink-0 text-brand-600" />
                <div>
                  <p className="text-xs text-ink-muted">{f.label}</p>
                  <p className="text-sm font-semibold">{f.value}</p>
                </div>
              </div>
            ))}
            <div className="border-t border-line pt-4">{cta}</div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
