import Link from "next/link";
import { t } from "@/lib/i18n";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <Logo />
      <p className="mt-10 text-7xl font-black text-brand-200">404</p>
      <h1 className="mt-4 text-2xl font-extrabold">{t.common.notFound}</h1>
      <p className="mt-2 text-ink-muted">{t.common.notFoundBody}</p>
      <Button asChild className="mt-6">
        <Link href="/">{t.common.goHome}</Link>
      </Button>
    </div>
  );
}
