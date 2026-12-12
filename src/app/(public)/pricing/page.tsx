import type { Metadata } from "next";
import Link from "next/link";
import { Check, Megaphone } from "lucide-react";
import { fmt, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/format";
import { PLANS, type PlanAudience } from "@/config/plans";
import { Badge, Card } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: t.nav.pricing };

export default function PricingPage() {
  const groups: PlanAudience[] = ["clients", "talent", "orgs"];
  return (
    <div className="container-page py-14">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{t.pricing.title}</h1>
        <p className="mt-4 text-lg text-ink-muted">{t.pricing.subtitle}</p>
      </div>
      <div className="mt-14 space-y-14">
        {groups.map((g) => (
          <section key={g}>
            <h2 className="mb-5 text-xl font-extrabold">{t.pricing.groups[g]}</h2>
            <div className="grid gap-5 md:grid-cols-2">
              {PLANS.filter((p) => p.audience === g).map((p) => (
                <Card key={p.id} className={`flex flex-col p-7 ${p.highlighted ? "border-brand-300 ring-1 ring-brand-200" : ""}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-lg font-bold">{p.name}</p>
                    {!p.available && (
                      <Badge tone="warning" className="whitespace-normal">
                        {t.pricing.comingSoon}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-3 text-4xl font-extrabold">
                    {p.priceMinor === 0 ? t.pricing.free : formatMoney(p.priceMinor, p.currency)}
                    {p.priceMinor > 0 && <span className="text-base font-medium text-ink-muted">{t.pricing.perMonth}</span>}
                  </p>
                  <p className="mt-1 text-sm text-ink-muted">
                    {p.commissionRate != null ? fmt(t.pricing.commission, { rate: Math.round(p.commissionRate * 100) }) : t.pricing.noCommission}
                  </p>
                  <ul className="mt-6 flex-1 space-y-2.5">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5 text-sm text-ink-soft">
                        <Check className="mt-0.5 size-4 shrink-0 text-brand-600" /> {f}
                      </li>
                    ))}
                  </ul>
                  {p.available ? (
                    <Button asChild className="mt-7" variant={p.highlighted ? "primary" : "secondary"}>
                      <Link href="/register">{t.pricing.startFree}</Link>
                    </Button>
                  ) : (
                    <Button className="mt-7 h-auto min-h-10 py-2 whitespace-normal" variant="secondary" disabled>
                      {t.pricing.comingSoon}
                    </Button>
                  )}
                </Card>
              ))}
            </div>
          </section>
        ))}
        <Card className="flex flex-col items-start gap-4 bg-night p-8 text-white sm:flex-row sm:items-center">
          <Megaphone className="size-8 shrink-0 text-brand-300" />
          <div className="flex-1">
            <p className="text-lg font-bold">{t.pricing.b2bTitle}</p>
            <p className="mt-1 text-sm text-white/70">{t.pricing.b2bBody}</p>
          </div>
          <Badge tone="dark">{t.pricing.contact}</Badge>
        </Card>
        <p className="text-center text-xs text-ink-faint">{t.pricing.disclaimer}</p>
      </div>
    </div>
  );
}
