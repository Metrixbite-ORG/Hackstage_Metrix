import Link from "next/link";
import { t } from "@/lib/i18n";
import { Logo } from "./logo";

export function PublicFooter() {
  return (
    <footer className="bg-night text-white/70">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo inverted />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">{t.brand.description}</p>
          <p className="mt-4 text-xs text-white/40">{t.footer.demoNotice}</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold text-white">{t.footer.product}</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/explore">{t.nav.explore}</Link></li>
            <li><Link className="hover:text-white" href="/talent">{t.nav.talent}</Link></li>
            <li><Link className="hover:text-white" href="/marketplace">{t.nav.marketplace}</Link></li>
            <li><Link className="hover:text-white" href="/opportunities">{t.nav.opportunities}</Link></li>
            <li><Link className="hover:text-white" href="/pricing">{t.nav.pricing}</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold text-white">{t.footer.legal}</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/legal/terms">{t.legal.terms}</Link></li>
            <li><Link className="hover:text-white" href="/legal/privacy">{t.legal.privacy}</Link></li>
            <li><a className="hover:text-white" href="/demo/CREDITS.md">{t.footer.photoCredits}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page py-5 text-xs text-white/40">
          © {new Date().getFullYear()} RISE · {t.brand.tagline} {t.footer.rights}
        </div>
      </div>
    </footer>
  );
}
