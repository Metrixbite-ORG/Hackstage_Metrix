import Link from "next/link";
import { Briefcase, Building2, Sparkles, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { isAIConfigured } from "@/server/ai/provider";
import { env } from "@/lib/env";
import { PageHeader, StatCard } from "@/components/shared";
import { Badge, Card } from "@/components/ui/primitives";
import { Logo } from "@/components/layout/logo";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();
  const [users, talents, orgs, opps, recent, aiCalls] = await Promise.all([
    db.user.count(),
    db.talentProfile.count(),
    db.organization.count(),
    db.opportunity.count(),
    db.user.findMany({ orderBy: { createdAt: "desc" }, take: 10, select: { id: true, name: true, createdAt: true, isDemo: true, role: true } }),
    db.aIUsageRecord.groupBy({ by: ["source"], _count: true }),
  ]);
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-surface">
        <div className="container-page flex h-16 items-center justify-between">
          <Logo href="/app" />
          <Link href="/app" className="text-sm font-semibold text-brand-700">
            {t.nav.dashboard}
          </Link>
        </div>
      </header>
      <main className="container-page space-y-8 py-10">
        <PageHeader title={t.admin.title} subtitle={t.admin.subtitle} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label={t.admin.users} value={users} icon={Users} />
          <StatCard label={t.admin.talents} value={talents} icon={Sparkles} />
          <StatCard label={t.admin.organizations} value={orgs} icon={Building2} />
          <StatCard label={t.admin.opportunities} value={opps} icon={Briefcase} />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <p className="mb-3 font-bold">{t.admin.recentUsers}</p>
            <ul className="divide-y divide-line text-sm">
              {recent.map((u) => (
                <li key={u.id} className="flex items-center justify-between py-2">
                  <span>{u.name}</span>
                  <span className="flex items-center gap-2 text-ink-muted">
                    {u.role === "ADMIN" && <Badge tone="brand">Admin</Badge>}
                    {u.isDemo && <Badge tone="outline">{t.common.demoData}</Badge>}
                    {formatDate(u.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="space-y-2 p-6 text-sm">
            <p className="mb-1 font-bold">{t.admin.system}</p>
            <p>AI: {isAIConfigured() ? `${env.AI_PROVIDER} (${t.admin.aiActive})` : t.admin.aiOff}</p>
            <p>{t.admin.payments}: {env.PAYMENTS_MODE === "demo" ? t.admin.paymentsDemo : t.admin.paymentsOff}</p>
            <p>{t.admin.storage}: {env.STORAGE_DRIVER}</p>
            <p>
              {t.admin.aiCalls}: {aiCalls.map((a) => `${a.source === "AI" ? "AI" : t.admin.fallback}: ${a._count}`).join(" · ") || "0"}
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}
