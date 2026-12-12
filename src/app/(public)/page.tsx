import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Camera,
  Check,
  Megaphone,
  Mic2,
  Search,
  Sparkles,
  Sprout,
  Users,
  Wand2,
  ListMusic,
  Target,
} from "lucide-react";
import { t } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteSets, getTaxonomy, listTalentCards } from "@/server/services/talent-queries";
import { Button } from "@/components/ui/button";
import { TalentCard, TalentGrid } from "@/features/talent/talent-card";
import { SectionHeader } from "@/components/shared";
import { PLANS } from "@/config/plans";
import { SearchBox } from "@/components/layout/header-bar";
import { formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const user = await getCurrentUser();
  const [talents, taxonomy, favs] = await Promise.all([
    listTalentCards({ portfolioItems: { some: {} } }, 8, { lastActiveAt: "desc" }),
    getTaxonomy(),
    getFavoriteSets(user?.id),
  ]);

  const benefitIcons = [Mic2, Users, Building2, Megaphone, Camera];
  const benefits = Object.values(t.landing.benefits);
  const aiIcons = [Wand2, Search, ListMusic, Target];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-night text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/hero/hero-01.webp" alt="" className="absolute inset-0 size-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-r from-night via-night/80 to-night/20" />
        <div className="relative container-page grid gap-12 py-20 sm:py-28 lg:grid-cols-[1.2fr_1fr] lg:py-32">
          <div className="max-w-2xl">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold tracking-wide text-white/80 backdrop-blur">
              <Sparkles className="size-3.5 text-brand-300" /> {t.landing.eyebrow}
            </p>
            <h1 className="text-5xl leading-[1.02] font-extrabold tracking-tight text-balance sm:text-6xl lg:text-7xl">
              {t.landing.heroTitle}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">{t.landing.heroSubtitle}</p>
            <SearchBox large className="mt-8 max-w-xl" />
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/explore">
                  {t.landing.ctaDiscover} <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="light">
                <Link href={user ? "/app/talent/activate" : "/register?next=/app/talent/activate"}>{t.landing.ctaJoin}</Link>
              </Button>
            </div>
          </div>
          <div className="relative hidden lg:block">
            <div className="absolute -top-4 right-0 grid w-[420px] grid-cols-2 gap-4">
              {talents.slice(0, 4).map((tal, i) => (
                <Link
                  key={tal.id}
                  href={`/talent/${tal.slug}`}
                  className={`group overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur ${i % 2 ? "translate-y-10" : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {tal.coverUrl && <img src={tal.coverUrl} alt={tal.displayName} className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                  <div className="p-3">
                    <p className="truncate text-sm font-bold">{tal.displayName}</p>
                    <p className="truncate text-xs text-white/60">{tal.primaryCategory}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Categories strip */}
      <section className="border-b border-line bg-surface">
        <div className="container-page flex gap-2 overflow-x-auto py-4">
          {taxonomy.top.map((c) => (
            <Link
              key={c.id}
              href={`/talent?category=${c.slug}`}
              className="shrink-0 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink-soft transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Talent discovery */}
      <section className="container-page py-20">
        <SectionHeader title={t.landing.discoveryTitle} subtitle={t.landing.discoverySubtitle} href="/talent" />
        <TalentGrid>
          {talents.map((tal) => (
            <TalentCard key={tal.id} talent={tal} favorited={favs.talents.has(tal.id)} />
          ))}
        </TalentGrid>
      </section>

      {/* Benefits */}
      <section className="bg-surface py-20">
        <div className="container-page">
          <h2 className="max-w-2xl text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{t.landing.benefitsTitle}</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {benefits.map((b, i) => {
              const Icon = benefitIcons[i]!;
              return (
                <div key={b.title} className="rounded-card border border-line bg-canvas p-6">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-4 font-bold">{b.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{b.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-20">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t.landing.howTitle}</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-4">
          {t.landing.how.map((step, i) => (
            <li key={step.title} className="relative">
              <span className="text-5xl font-black text-brand-200">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 text-lg font-bold">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* AI */}
      <section className="bg-night py-20 text-white">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-brand-300">
              <Sparkles className="size-4" /> AI
            </p>
            <h2 className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{t.landing.aiTitle}</h2>
            <p className="mt-3 text-white/65">{t.landing.aiSubtitle}</p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.landing.ai.map((f, i) => {
              const Icon = aiIcons[i]!;
              return (
                <div key={f.title} className="rounded-card border border-white/10 bg-night-soft p-6">
                  <Icon className="size-6 text-brand-300" />
                  <h3 className="mt-4 font-bold">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/60">{f.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Emerging */}
      <section className="container-page grid items-center gap-10 py-20 lg:grid-cols-2">
        <div className="grid grid-cols-3 gap-3">
          {talents.slice(4, 7).map((tal) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={tal.id} src={tal.avatarUrl ?? tal.coverUrl ?? ""} alt={tal.displayName} className="aspect-[3/4] w-full rounded-2xl object-cover" />
          ))}
        </div>
        <div>
          <span className="inline-flex size-11 items-center justify-center rounded-xl bg-coral-100 text-coral-500">
            <Sprout className="size-5" />
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{t.landing.emergingTitle}</h2>
          <p className="mt-4 leading-relaxed text-ink-muted">{t.landing.emergingBody}</p>
          <Button asChild variant="dark" className="mt-6">
            <Link href="/talent?emerging=1">{t.landing.emergingCta}</Link>
          </Button>
        </div>
      </section>

      {/* Pricing preview */}
      <section className="bg-surface py-20">
        <div className="container-page">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{t.landing.pricingTitle}</h2>
            <p className="mt-3 text-ink-muted">{t.landing.pricingBody}</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {PLANS.filter((p) => ["client-free", "talent-free", "talent-pro"].includes(p.id)).map((p) => (
              <div key={p.id} className={`rounded-card border p-6 ${p.highlighted ? "border-brand-300 bg-brand-50/50" : "border-line bg-canvas"}`}>
                <p className="font-bold">{p.name}</p>
                <p className="mt-2 text-3xl font-extrabold">
                  {p.priceMinor === 0 ? t.pricing.free : formatMoney(p.priceMinor, p.currency)}
                  {p.priceMinor > 0 && <span className="text-base font-medium text-ink-muted">{t.pricing.perMonth}</span>}
                </p>
                <ul className="mt-4 space-y-2 text-sm text-ink-soft">
                  {p.features.slice(0, 3).map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-brand-600" /> {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Button asChild variant="secondary" className="mt-8">
            <Link href="/pricing">{t.landing.pricingCta}</Link>
          </Button>
        </div>
      </section>

      {/* Final CTA */}
      <section className="container-page py-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-brand-700 px-8 py-16 text-center text-white sm:px-16">
          <div className="absolute -top-24 -right-24 size-72 rounded-full bg-brand-500/50 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 size-72 rounded-full bg-coral-500/30 blur-3xl" />
          <h2 className="relative text-4xl font-extrabold tracking-tight sm:text-5xl">{t.landing.finalTitle}</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-white/80">{t.landing.finalBody}</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" variant="light">
              <Link href="/explore">{t.landing.ctaDiscover}</Link>
            </Button>
            {!user && (
              <Button asChild size="lg" variant="dark">
                <Link href="/register">{t.nav.register}</Link>
              </Button>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
