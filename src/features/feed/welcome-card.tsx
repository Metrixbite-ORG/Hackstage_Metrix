"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, Search, Sparkles, X } from "lucide-react";
import { fmt, t } from "@/lib/i18n";
import { Card } from "@/components/ui/primitives";

/** First-visit guidance on the feed, tailored to onboarding intents. Never forces a dashboard. */
export function WelcomeCard({ name, intents, hasTalent }: { name: string; intents: string[]; hasTalent: boolean }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const steps = [
    (intents.includes("promote") || intents.includes("find-gigs")) && {
      href: hasTalent ? "/app/talent/profile" : "/app/talent/activate",
      label: t.feed.welcomeArtist,
      icon: Sparkles,
    },
    (intents.includes("recruit") || intents.includes("organize-events")) && { href: "/app/organizations/new", label: t.feed.welcomeOrg, icon: Building2 },
    { href: "/search", label: t.feed.welcomeDiscover, icon: Search },
  ].filter((v): v is { href: string; label: string; icon: typeof Search } => !!v);
  return (
    <Card className="relative overflow-hidden bg-night p-5 text-white sm:p-6">
      <button type="button" onClick={() => setOpen(false)} aria-label={t.feed.dismiss} className="absolute top-3 right-3 cursor-pointer rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white">
        <X className="size-4" />
      </button>
      <p className="text-xl font-extrabold">{fmt(t.feed.welcomeTitle, { name })}</p>
      <p className="mt-1 max-w-xl text-sm text-white/70">{t.feed.welcomeBody}</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {steps.map((s) => (
          <Link key={s.href} href={s.href} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">
            <s.icon className="size-4 text-brand-300" /> {s.label} <ArrowRight className="size-3.5" />
          </Link>
        ))}
      </div>
    </Card>
  );
}
