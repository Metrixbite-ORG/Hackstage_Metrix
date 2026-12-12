import Link from "next/link";
import { Building2, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { labels, t } from "@/lib/i18n";
import { EmptyState, PageHeader } from "@/components/shared";
import { Avatar, Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

export default async function OrganizationsPage() {
  const user = await requireUser("/app/organizations");
  return (
    <div>
      <PageHeader
        title={t.organizations.title}
        actions={
          <Button asChild>
            <Link href="/app/organizations/new">
              <Plus /> {t.organizations.new}
            </Link>
          </Button>
        }
      />
      {user.memberships.length ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {user.memberships.map((m) => (
            <Link key={m.id} href={`/app/organizations/${m.organizationId}`}>
              <Card className="flex items-center gap-4 p-5 transition-shadow hover:shadow-lift">
                <Avatar src={m.organization.logoUrl} name={m.organization.name} size="lg" className="rounded-2xl" />
                <div className="min-w-0">
                  <p className="truncate font-bold">{m.organization.name}</p>
                  <p className="text-sm text-ink-muted">{labels.organizationType[m.organization.type]}</p>
                  <Badge tone="outline" className="mt-1">
                    {labels.organizationRole[m.role]}
                  </Badge>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState icon={Building2} title={t.organizations.empty} />
      )}
    </div>
  );
}
