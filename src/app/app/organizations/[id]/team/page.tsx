import { requireOrgMember } from "@/lib/auth/org";
import { db } from "@/lib/db";
import { labels, t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/shared";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { roleAllows } from "@/server/permissions";
import { AddMemberForm, RemoveMemberButton } from "@/features/organizations/team-manager";

export default async function OrgTeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { organization, membership, user } = await requireOrgMember(id);
  const canManage = roleAllows(membership.role, "manageOrganization");
  const members = await db.organizationMember.findMany({
    where: { organizationId: id },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { name: true, image: true } } },
  });
  return (
    <div>
      <PageHeader title={`${t.organizations.teamTitle} · ${organization.name}`} subtitle={t.organizations.teamSubtitle} />
      {canManage && (
        <div className="mb-6">
          <AddMemberForm organizationId={id} />
        </div>
      )}
      <Card className="divide-y divide-line">
        {members.map((m) => (
          <div key={m.id} className="flex items-center gap-3 p-4">
            <Avatar src={m.user.image} name={m.user.name} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{m.user.name}</p>
              <p className="text-xs text-ink-muted">{formatDate(m.createdAt)}</p>
            </div>
            <Badge tone={m.role === "OWNER" ? "brand" : "neutral"}>{labels.organizationRole[m.role]}</Badge>
            {canManage && m.userId !== user.id && <RemoveMemberButton organizationId={id} memberId={m.id} />}
          </div>
        ))}
      </Card>
    </div>
  );
}
