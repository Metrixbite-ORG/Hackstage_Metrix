"use client";
import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/overlays";
import { NavLink } from "./nav-link";

export function MobileNav({ links, signedIn }: { links: { href: string; label: string }[]; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t.nav.openMenu}>
          <Menu className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent title="RISE" className="top-4 translate-y-0">
        <nav className="flex flex-col gap-1" aria-label={t.nav.mobileNav}>
          {links.map((l) => (
            <NavLink key={l.href} href={l.href} variant="side" onNavigate={() => setOpen(false)}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-5 flex flex-col gap-2 border-t border-line pt-5">
          {signedIn ? (
            <Button asChild variant="dark" onClick={() => setOpen(false)}>
              <Link href="/app">{t.nav.dashboard}</Link>
            </Button>
          ) : (
            <>
              <Button asChild onClick={() => setOpen(false)}>
                <Link href="/register">{t.nav.register}</Link>
              </Button>
              <Button asChild variant="secondary" onClick={() => setOpen(false)}>
                <Link href="/login">{t.nav.login}</Link>
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
